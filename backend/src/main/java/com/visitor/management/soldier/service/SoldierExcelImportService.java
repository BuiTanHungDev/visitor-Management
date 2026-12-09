
package com.visitor.management.soldier.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.soldier.dto.SoldierExcelImportPreviewResponse;
import com.visitor.management.soldier.dto.SoldierExcelImportResponse;
import com.visitor.management.soldier.dto.SoldierExcelImportRowError;
import com.visitor.management.soldier.dto.SoldierExcelImportValidRow;
import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.soldier.repository.SoldierRepository;

import lombok.RequiredArgsConstructor;

import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SoldierExcelImportService {

    private static final String ACTIVE = "ACTIVE";
    private static final String REGIMENT = "REGIMENT";
    private static final String BATTALION = "BATTALION";
    private static final String COMPANY = "COMPANY";
    private static final String PLATOON = "PLATOON";
    private static final String SQUAD = "SQUAD";
    private static final String GUN_CREW = "GUN_CREW";

    private static final String REGIMENT_95_CODE = "e95";
    private static final int MAX_ROWS = 5000;

    private static final String[] EXPECTED_HEADERS = {
            "họ và tên",
            "cấp bậc",
            "chức vụ",
            "tiểu đội",
            "trung đội",
            "đại đội",
            "tiểu đoàn",
            "trung đoàn"
    };

    private final SoldierRepository soldierRepository;
    private final OrganizationUnitRepository organizationUnitRepository;

    // =========================================================
    // PREVIEW
    // =========================================================

    @Transactional(readOnly = true)
    public SoldierExcelImportPreviewResponse previewImport(
            MultipartFile file) {

        validateFile(file);

        try {
            byte[] bytes = file.getBytes();
            String fileHash = calculateFileHash(bytes);

            ParsedImport parsed = parseImportFile(bytes);

            return new SoldierExcelImportPreviewResponse(
                    fileHash,
                    parsed.totalRows(),
                    parsed.validRows().size(),
                    parsed.errors().size(),
                    parsed.validRows(),
                    parsed.errors());

        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Không thể đọc file Excel.");
        }
    }

    // =========================================================
    // CONFIRM
    // =========================================================

    @Transactional
    public SoldierExcelImportResponse confirmImport(
            MultipartFile file,
            String expectedFileHash) {

        validateFile(file);

        if (expectedFileHash == null || expectedFileHash.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu mã xác thực file Excel.");
        }

        try {
            byte[] bytes = file.getBytes();
            String actualHash = calculateFileHash(bytes);

            if (!actualHash.equalsIgnoreCase(expectedFileHash.trim())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "File Excel đã thay đổi sau khi xem trước. "
                                + "Vui lòng tải lên và kiểm tra lại.");
            }

            // Kiểm tra lại toàn bộ dữ liệu tại thời điểm xác nhận.
            ParsedImport parsed = parseImportFile(bytes);

            if (!parsed.soldiers().isEmpty()) {
                soldierRepository.saveAll(parsed.soldiers());
            }

            return new SoldierExcelImportResponse(
                    parsed.totalRows(),
                    parsed.soldiers().size(),
                    parsed.errors().size(),
                    parsed.errors());

        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Không thể đọc file Excel.");
        }
    }

    // =========================================================
    // PARSE FILE
    // =========================================================

    /**
     * Mẫu Excel 8 cột:
     *
     * A: Họ và tên
     * B: Cấp bậc
     * C: Chức vụ
     * D: Tiểu đội
     * E: Trung đội
     * F: Đại đội
     * G: Tiểu đoàn
     * H: Trung đoàn
     *
     * Mỗi dòng là một quân nhân.
     * Các cột đơn vị nhập bằng mã đơn vị.
     * Tiểu đoàn có thể để trống nếu Đại đội trực thuộc Trung đoàn.
     *
     * Phương thức chỉ kiểm tra và tạo dữ liệu trong bộ nhớ.
     * Không ghi database.
     */
    private ParsedImport parseImportFile(byte[] fileBytes) {

        List<SoldierExcelImportValidRow> validRows = new ArrayList<>();
        List<SoldierExcelImportRowError> errors = new ArrayList<>();
        List<Soldier> soldiersToSave = new ArrayList<>();

        Map<UUID, OrganizationUnit> activeUnits = loadActiveUnits();
        OrganizationUnit regiment95 = findRegiment95(activeUnits);

        Set<String> existingKeys = new HashSet<>();

        for (Soldier soldier : soldierRepository.findAll()) {
            if (soldier.getUnit() == null) {
                continue;
            }

            existingKeys.add(
                    buildDuplicateKey(
                            soldier.getFullName(),
                            soldier.getUnit().getId()));
        }

        Set<String> importedKeys = new HashSet<>();
        int totalRows = 0;

        try (Workbook workbook = WorkbookFactory.create(
                new ByteArrayInputStream(fileBytes))) {

            if (workbook.getNumberOfSheets() == 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "File Excel không có trang tính.");
            }

            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();

            validateHeaders(sheet.getRow(0), formatter);

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {

                Row row = sheet.getRow(i);

                if (isEmptyRow(row, formatter)) {
                    continue;
                }

                totalRows++;

                if (totalRows > MAX_ROWS) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "File Excel vượt quá giới hạn 5000 dòng dữ liệu.");
                }

                int rowNumber = i + 1;

                String fullName = getCellValue(row, 0, formatter);
                String rankName = getCellValue(row, 1, formatter);
                String positionTitle = getCellValue(row, 2, formatter);

                String squadCode = getCellValue(row, 3, formatter);
                String platoonCode = getCellValue(row, 4, formatter);
                String companyCode = getCellValue(row, 5, formatter);
                String battalionCode = getCellValue(row, 6, formatter);
                String regimentCode = getCellValue(row, 7, formatter);

                try {
                    validateSoldierFields(
                            fullName,
                            rankName,
                            positionTitle);

                    OrganizationUnit soldierUnit = resolveSoldierUnit(
                            squadCode,
                            platoonCode,
                            companyCode,
                            battalionCode,
                            regimentCode,
                            activeUnits,
                            regiment95);

                    String normalizedName = normalizeName(fullName);
                    String duplicateKey = buildDuplicateKey(
                            normalizedName,
                            soldierUnit.getId());

                    if (existingKeys.contains(duplicateKey)) {
                        throw new IllegalArgumentException(
                                "Quân nhân đã tồn tại trong đơn vị này.");
                    }

                    if (!importedKeys.add(duplicateKey)) {
                        throw new IllegalArgumentException(
                                "Trùng họ tên và đơn vị với một dòng khác trong file Excel.");
                    }

                    Soldier soldier = new Soldier();
                    soldier.setId(UUID.randomUUID());
                    soldier.setUnit(soldierUnit);
                    soldier.setServiceNumber(null);
                    soldier.setFullName(normalizedName);
                    soldier.setRankName(emptyToNull(rankName));
                    soldier.setPositionTitle(emptyToNull(positionTitle));
                    soldier.setJoinedAt(null);
                    soldier.setStatus(ACTIVE);

                    soldiersToSave.add(soldier);

                    validRows.add(new SoldierExcelImportValidRow(
                            rowNumber,
                            soldier.getFullName(),
                            soldier.getRankName(),
                            soldier.getPositionTitle(),
                            buildUnitPath(
                                    squadCode,
                                    platoonCode,
                                    companyCode,
                                    battalionCode,
                                    regimentCode),
                            soldierUnit.getUnitName()));

                } catch (IllegalArgumentException exception) {
                    errors.add(new SoldierExcelImportRowError(
                            rowNumber,
                            emptyToNull(fullName),
                            exception.getMessage()));
                }
            }

        } catch (ResponseStatusException exception) {
            throw exception;

        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Không thể đọc file Excel. "
                            + "Vui lòng kiểm tra định dạng và nội dung file.");
        }

        return new ParsedImport(
                totalRows,
                validRows,
                errors,
                soldiersToSave);
    }

    // =========================================================
    // HEADER VALIDATION
    // =========================================================

    private void validateHeaders(
            Row headerRow,
            DataFormatter formatter) {

        if (headerRow == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File Excel không có dòng tiêu đề.");
        }

        for (int i = 0; i < EXPECTED_HEADERS.length; i++) {
            String actual = normalizeHeader(
                    getCellValue(headerRow, i, formatter));

            String expected = normalizeHeader(EXPECTED_HEADERS[i]);

            if (!expected.equals(actual)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Sai tiêu đề cột " + (i + 1)
                                + ". Yêu cầu: " + EXPECTED_HEADERS[i] + ".");
            }
        }

        // Không cho phép có dữ liệu ngoài phạm vi 8 cột.
        short lastCell = headerRow.getLastCellNum();

        if (lastCell > 8) {
            for (int i = 8; i < lastCell; i++) {
                if (!getCellValue(headerRow, i, formatter).isBlank()) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Mẫu Excel chỉ được phép có đúng 8 cột.");
                }
            }
        }
    }

    // =========================================================
    // SOLDIER VALIDATION
    // =========================================================

    private void validateSoldierFields(
            String fullName,
            String rankName,
            String positionTitle) {

        if (isBlank(fullName)) {
            throw new IllegalArgumentException(
                    "Họ và tên không được để trống.");
        }

        if (normalizeName(fullName).length() > 150) {
            throw new IllegalArgumentException(
                    "Họ và tên không được vượt quá 150 ký tự.");
        }

        if (!isBlank(rankName) && rankName.trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Cấp bậc không được vượt quá 100 ký tự.");
        }

        if (!isBlank(positionTitle)
                && positionTitle.trim().length() > 150) {
            throw new IllegalArgumentException(
                    "Chức vụ không được vượt quá 150 ký tự.");
        }
    }

    // =========================================================
    // ORGANIZATION TREE
    // =========================================================

    private Map<UUID, OrganizationUnit> loadActiveUnits() {

        Map<UUID, OrganizationUnit> result = new HashMap<>();

        for (OrganizationUnit unit : organizationUnitRepository.findByStatusOrderByUnitNameAsc(ACTIVE)) {

            result.put(unit.getId(), unit);
        }

        return result;
    }

    private OrganizationUnit findRegiment95(
            Map<UUID, OrganizationUnit> activeUnits) {

        List<OrganizationUnit> matches = activeUnits.values()
                .stream()
                .filter(unit -> REGIMENT.equalsIgnoreCase(unit.getUnitType()))
                .filter(unit -> REGIMENT_95_CODE.equals(
                        normalizeUnitCode(unit.getUnitCode())))
                .toList();

        if (matches.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không tìm thấy Trung đoàn 95 có mã e95 đang hoạt động.");
        }

        if (matches.size() > 1) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Có nhiều đơn vị Trung đoàn cùng mã e95. "
                            + "Vui lòng kiểm tra dữ liệu tổ chức.");
        }

        OrganizationUnit regiment = matches.get(0);

        if (regiment.getParentUnit() != null) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Dữ liệu Trung đoàn 95 không hợp lệ: "
                            + "Trung đoàn gốc không được có đơn vị cha.");
        }

        return regiment;
    }

    /**
     * Xác định đơn vị lá theo mã trong 5 cột đơn vị.
     *
     * Quy tắc:
     * - Trung đoàn: bắt buộc là e95.
     * - Tiểu đoàn: có thể bỏ trống.
     * - Đại đội: có thể trực thuộc Tiểu đoàn hoặc trực tiếp Trung đoàn.
     * - Trung đội: phải là con trực tiếp của cấp đơn vị gần nhất đã khai báo.
     * - Tiểu đội: phải là con trực tiếp của Trung đội.
     * - Đơn vị lá chấp nhận SQUAD hoặc GUN_CREW.
     *
     * Mọi cấp được khai báo đều phải là con trực tiếp của cấp trước đó.
     */
    private OrganizationUnit resolveSoldierUnit(
            String squadCode,
            String platoonCode,
            String companyCode,
            String battalionCode,
            String regimentCode,
            Map<UUID, OrganizationUnit> activeUnits,
            OrganizationUnit regiment95) {

        if (isBlank(regimentCode)) {
            throw new IllegalArgumentException(
                    "Mã Trung đoàn không được để trống.");
        }

        if (!REGIMENT_95_CODE.equals(normalizeUnitCode(regimentCode))) {
            throw new IllegalArgumentException(
                    "Chỉ được nhập quân nhân thuộc Trung đoàn 95 (e95).");
        }

        if (isBlank(platoonCode)) {
            throw new IllegalArgumentException(
                    "Mã Trung đội không được để trống.");
        }

        if (isBlank(squadCode)) {
            throw new IllegalArgumentException(
                    "Mã Tiểu đội không được để trống.");
        }

        OrganizationUnit current = regiment95;

        // Tiểu đoàn là cấp tùy chọn.
        if (!isBlank(battalionCode)) {
            current = findDirectChild(
                    activeUnits,
                    current,
                    battalionCode,
                    BATTALION);
        }

        // Đại đội có thể trực thuộc Tiểu đoàn hoặc trực tiếp Trung đoàn.
        if (!isBlank(companyCode)) {
            current = findDirectChild(
                    activeUnits,
                    current,
                    companyCode,
                    COMPANY);
        }

        // Trung đội là con trực tiếp của cấp gần nhất đã khai báo.
        current = findDirectChild(
                activeUnits,
                current,
                platoonCode,
                PLATOON);

        // Tiểu đội hoặc Khẩu đội là đơn vị lá.
        return findDirectChild(
                activeUnits,
                current,
                squadCode,
                SQUAD,
                GUN_CREW);
    }

    private OrganizationUnit findDirectChild(
            Map<UUID, OrganizationUnit> activeUnits,
            OrganizationUnit parent,
            String requestedCode,
            String... allowedTypes) {

        if (isBlank(requestedCode)) {
            throw new IllegalArgumentException(
                    "Mã đơn vị không được để trống.");
        }

        String normalizedCode = normalizeUnitCode(requestedCode);

        List<OrganizationUnit> matches = activeUnits.values()
                .stream()
                .filter(unit -> unit.getParentUnit() != null)
                .filter(unit -> parent.getId().equals(
                        unit.getParentUnit().getId()))
                .filter(unit -> normalizedCode.equals(
                        normalizeUnitCode(unit.getUnitCode())))
                .filter(unit -> hasAllowedType(unit, allowedTypes))
                .toList();

        if (matches.isEmpty()) {
            throw new IllegalArgumentException(
                    "Không tìm thấy đơn vị mã '" + requestedCode.trim()
                            + "' đúng cấp và trực thuộc '"
                            + parent.getUnitCode() + "'.");
        }

        if (matches.size() > 1) {
            throw new IllegalArgumentException(
                    "Có nhiều đơn vị con cùng mã '"
                            + requestedCode.trim()
                            + "'. Vui lòng kiểm tra cây đơn vị.");
        }

        return matches.get(0);
    }

    private boolean hasAllowedType(
            OrganizationUnit unit,
            String... allowedTypes) {

        for (String allowedType : allowedTypes) {
            if (allowedType.equalsIgnoreCase(unit.getUnitType())) {
                return true;
            }
        }

        return false;
    }

    // =========================================================
    // EXCEL HELPERS
    // =========================================================

    private boolean isEmptyRow(
            Row row,
            DataFormatter formatter) {

        if (row == null) {
            return true;
        }

        for (int i = 0; i < 8; i++) {
            if (!getCellValue(row, i, formatter).isBlank()) {
                return false;
            }
        }

        return true;
    }

    private String getCellValue(
            Row row,
            int columnIndex,
            DataFormatter formatter) {

        if (row == null || row.getCell(columnIndex) == null) {
            return "";
        }

        return formatter.formatCellValue(
                row.getCell(columnIndex)).trim();
    }

    private String buildUnitPath(
            String squadCode,
            String platoonCode,
            String companyCode,
            String battalionCode,
            String regimentCode) {

        List<String> parts = new ArrayList<>();

        addIfNotBlank(parts, squadCode);
        addIfNotBlank(parts, platoonCode);
        addIfNotBlank(parts, companyCode);
        addIfNotBlank(parts, battalionCode);
        addIfNotBlank(parts, regimentCode);

        return String.join("/", parts);
    }

    private void addIfNotBlank(List<String> values, String value) {
        if (!isBlank(value)) {
            values.add(value.trim());
        }
    }

    // =========================================================
    // FILE VALIDATION AND HASH
    // =========================================================

    private void validateFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng chọn file Excel.");
        }

        String filename = file.getOriginalFilename();

        if (filename == null
                || !filename.toLowerCase(Locale.ROOT).endsWith(".xlsx")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chỉ chấp nhận file Excel định dạng .xlsx.");
        }
    }

    private String calculateFileHash(byte[] bytes) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            return HexFormat.of().formatHex(
                    digest.digest(bytes));

        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(
                    "Không thể tạo mã xác thực file.",
                    exception);
        }
    }

    // =========================================================
    // NORMALIZATION
    // =========================================================

    private String buildDuplicateKey(
            String fullName,
            UUID unitId) {

        return normalize(fullName) + "|" + unitId;
    }

    private String normalizeName(String value) {

        return value == null
                ? ""
                : value.trim().replaceAll("\\s+", " ");
    }

    private String normalize(String value) {
        return normalizeName(value).toLowerCase(Locale.ROOT);
    }

    private String normalizeHeader(String value) {
        return normalize(value);
    }

    private String normalizeUnitCode(String value) {

        return value == null
                ? ""
                : value.trim()
                        .replaceAll("\\s+", "")
                        .toLowerCase(Locale.ROOT);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String emptyToNull(String value) {
        return isBlank(value) ? null : value.trim();
    }

    // =========================================================
    // RESULT
    // =========================================================
    /**
     * Vô hiệu hóa API import một bước cũ.
     * Luồng chính thức phải sử dụng preview rồi confirm.
     */
    @Deprecated
    @Transactional
    public SoldierExcelImportResponse importSoldiers(MultipartFile file) {
        throw new ResponseStatusException(
                HttpStatus.GONE,
                "API nhập Excel một bước đã ngừng sử dụng. "
                        + "Vui lòng sử dụng chức năng xem trước và xác nhận nhập.");
    }

    private record ParsedImport(
            int totalRows,
            List<SoldierExcelImportValidRow> validRows,
            List<SoldierExcelImportRowError> errors,
            List<Soldier> soldiers) {
    }
}
