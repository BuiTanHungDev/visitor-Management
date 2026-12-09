
package com.visitor.management.soldier.controller;

import com.visitor.management.soldier.dto.SoldierExcelImportPreviewResponse;
import com.visitor.management.soldier.dto.SoldierExcelImportResponse;
import com.visitor.management.soldier.service.SoldierExcelImportService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/soldiers")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('SOLDIER_IMPORT')")
public class SoldierExcelImportController {

    private final SoldierExcelImportService soldierExcelImportService;

    /**
     * Xem trước dữ liệu từ file Excel.
     * Không ghi dữ liệu vào database.
     */
    @PostMapping(
            value = "/import-excel/preview",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<SoldierExcelImportPreviewResponse> previewImport(
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(
                soldierExcelImportService.previewImport(file)
        );
    }

    /**
     * Xác nhận nhập dữ liệu sau khi đã xem trước.
     */
    @PostMapping(
            value = "/import-excel/confirm",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<SoldierExcelImportResponse> confirmImport(
            @RequestParam("file") MultipartFile file,
            @RequestParam("fileHash") String fileHash
    ) {
        return ResponseEntity.ok(
                soldierExcelImportService.confirmImport(file, fileHash)
        );
    }
}
