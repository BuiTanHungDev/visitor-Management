
package com.visitor.management.gate.service;

import com.visitor.management.gate.dto.GateTrackingResponse;
import com.visitor.management.gate.dto.GateTrackingSummaryResponse;
import com.visitor.management.gate.dto.GateVisitorDetailResponse;
import com.visitor.management.gate.dto.UnitReportItemResponse;
import com.visitor.management.gate.entity.VisitAttendance;
import com.visitor.management.gate.repository.VisitAttendanceRepository;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.registration.repository.VisitRegistrationRepository;
import com.visitor.management.soldier.entity.Soldier;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GateTrackingService {

    private static final String STATUS_APPROVED = "APPROVED";
    private static final String STATUS_ACTIVE = "ACTIVE";

    private final VisitRegistrationRepository registrationRepository;
    private final VisitAttendanceRepository attendanceRepository;

    public GateTrackingResponse getReport(
            LocalDate fromDate,
            LocalDate toDate,
            String unitId,
            String status,
            String keyword,
            int page,
            int size) {

        if (fromDate == null || toDate == null) {
            throw new IllegalArgumentException(
                    "Vui lòng cung cấp khoảng thời gian báo cáo.");
        }

        if (fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException(
                    "Ngày bắt đầu không được lớn hơn ngày kết thúc.");
        }

        int pageIndex = Math.max(page, 0);
        int pageSize = Math.max(1, Math.min(size, 100));

        List<VisitRegistration> registrations = registrationRepository
                .findByVisitDateBetweenAndStatusOrderByVisitDateAscExpectedArrivalTimeAsc(
                        fromDate,
                        toDate,
                        STATUS_APPROVED);

        List<GateVisitorDetailResponse> allItems = new ArrayList<>();

        Set<UUID> matchedRegistrationIds = new LinkedHashSet<>();
        Set<UUID> registrationIds = registrations.stream()
                .map(VisitRegistration::getId)
                .collect(java.util.stream.Collectors.toSet());

        Map<UUID, Map<UUID, VisitAttendance>> attendanceByRegistration = new HashMap<>();

        if (!registrationIds.isEmpty()) {
            List<VisitAttendance> allAttendances = attendanceRepository.findByRegistration_IdIn(registrationIds);

            for (VisitAttendance attendance : allAttendances) {
                UUID registrationId = attendance.getRegistration().getId();
                UUID participantId = attendance.getParticipant().getId();

                attendanceByRegistration
                        .computeIfAbsent(registrationId, id -> new HashMap<>())
                        .put(participantId, attendance);
            }
        }
        for (VisitRegistration registration : registrations) {

            Soldier soldier = registration.getSoldier();

            if (soldier == null || soldier.getUnit() == null) {
                continue;
            }

            OrganizationUnit unit = soldier.getUnit();

            if (unitId != null
                    && !unitId.isBlank()
                    && !"ALL".equalsIgnoreCase(unitId)
                    && !unit.getId().toString().equals(unitId)) {
                continue;
            }

            Map<UUID, VisitAttendance> attendanceMap = attendanceByRegistration.getOrDefault(
                    registration.getId(),
                    Map.of());

            List<RegistrationParticipant> participants = registration.getParticipants()
                    .stream()
                    .filter(p -> STATUS_ACTIVE.equals(p.getStatus()))
                    .sorted(
                            Comparator.comparing(
                                    RegistrationParticipant::getFullName,
                                    Comparator.nullsLast(
                                            String.CASE_INSENSITIVE_ORDER)))
                    .toList();

            for (RegistrationParticipant participant : participants) {

                VisitAttendance attendance = attendanceMap.get(participant.getId());

                String visitorStatus = resolveStatus(attendance);

                if (status != null
                        && !status.isBlank()
                        && !"ALL".equalsIgnoreCase(status)
                        && !visitorStatus.equalsIgnoreCase(status)) {
                    continue;
                }

                String unitPath = buildUnitPath(unit);

                GateVisitorDetailResponse item = buildVisitorDetail(
                        registration,
                        participant,
                        soldier,
                        unit,
                        unitPath,
                        attendance,
                        visitorStatus);

                if (!matchesKeyword(item, keyword)) {
                    continue;
                }

                allItems.add(item);
                matchedRegistrationIds.add(registration.getId());
            }
        }

        List<UnitReportItemResponse> unitSummaries = buildUnitSummaries(allItems);

        long totalItems = allItems.size();

        int totalPages = totalItems == 0
                ? 0
                : (int) Math.ceil(
                        (double) totalItems / pageSize);

        long startLong = (long) pageIndex * pageSize;

        List<GateVisitorDetailResponse> pageItems;

        if (startLong >= totalItems) {
            pageItems = List.of();
        } else {
            int start = (int) startLong;
            int end = Math.min(start + pageSize, allItems.size());

            pageItems = allItems.subList(start, end);
        }

        long checkedInCount = allItems.stream()
                .filter(item -> !"EXPECTED".equals(item.status()))
                .count();

        long checkedOutCount = allItems.stream()
                .filter(item -> "CHECKED_OUT".equals(item.status()))
                .count();

        long currentlyInsideCount = checkedInCount - checkedOutCount;

        GateTrackingSummaryResponse summary = new GateTrackingSummaryResponse(
                matchedRegistrationIds.size(),
                totalItems,
                checkedInCount,
                checkedOutCount,
                currentlyInsideCount);

        return new GateTrackingResponse(
                pageItems,
                totalItems,
                totalPages,
                pageIndex,
                pageSize,
                summary,
                unitSummaries);
    }

    private String resolveStatus(VisitAttendance attendance) {

        if (attendance == null) {
            return "EXPECTED";
        }

        if (attendance.getGateExitConfirmedAt() != null) {
            return "CHECKED_OUT";
        }

        return "INSIDE";
    }

    private GateVisitorDetailResponse buildVisitorDetail(
            VisitRegistration registration,
            RegistrationParticipant participant,
            Soldier soldier,
            OrganizationUnit unit,
            String unitPath,
            VisitAttendance attendance,
            String status) {

        return new GateVisitorDetailResponse(
                participant.getId(),
                registration.getId(),
                participant.getFullName(),
                participant.getIdentityDocumentNumber(),
                participant.getPhone(),
                participant.getRelationshipType(),
                soldier.getFullName(),
                soldier.getRankName(),
                unit.getId(),
                unit.getUnitCode(),
                unit.getUnitName(),
                unitPath,
                registration.getVisitDate(),
                attendance == null
                        ? null
                        : attendance.getCheckedInAt(),
                attendance == null
                        ? null
                        : attendance.getGateExitConfirmedAt(),
                attendance == null
                        || attendance.getCheckedInBy() == null
                                ? null
                                : attendance.getCheckedInBy().getFullName(),
                attendance == null
                        || attendance.getGateExitConfirmedBy() == null
                                ? null
                                : attendance.getGateExitConfirmedBy().getFullName(),
                attendance != null
                        ? attendance.getNotes()
                        : participant.getNotes(),
                status);
    }

    private String buildUnitPath(OrganizationUnit unit) {

        List<String> codes = new ArrayList<>();

        OrganizationUnit current = unit;

        while (current != null) {

            String code = current.getUnitCode();

            if (code == null || code.isBlank()) {
                code = current.getUnitName();
            }

            if (code != null && !code.isBlank()) {
                codes.add(code);
            }

            current = current.getParentUnit();
        }

        java.util.Collections.reverse(codes);

        return String.join("/", codes);
    }

    private boolean matchesKeyword(
            GateVisitorDetailResponse item,
            String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return true;
        }

        String search = keyword
                .trim()
                .toLowerCase(Locale.ROOT);

        return contains(item.visitorName(), search)
                || contains(item.idNumber(), search)
                || contains(item.phoneNumber(), search)
                || contains(item.relationship(), search)
                || contains(item.soldierName(), search)
                || contains(item.unitCode(), search)
                || contains(item.unitName(), search)
                || contains(item.unitPath(), search);
    }

    private boolean contains(String value, String search) {

        return value != null
                && value.toLowerCase(Locale.ROOT).contains(search);
    }

    private List<UnitReportItemResponse> buildUnitSummaries(
            List<GateVisitorDetailResponse> items) {

        Map<UUID, UnitAccumulator> grouped = new LinkedHashMap<>();

        for (GateVisitorDetailResponse item : items) {

            UnitAccumulator accumulator = grouped.computeIfAbsent(
                    item.unitId(),
                    id -> new UnitAccumulator(
                            item.unitId(),
                            item.unitCode(),
                            item.unitName(),
                            item.unitPath()));

            accumulator.registrationIds.add(item.registrationId());
            accumulator.participantCount++;

            if (!"EXPECTED".equals(item.status())) {
                accumulator.checkedInCount++;
            }

            if ("CHECKED_OUT".equals(item.status())) {
                accumulator.checkedOutCount++;
            }
        }

        return grouped.values()
                .stream()
                .map(accumulator -> new UnitReportItemResponse(
                        accumulator.id,
                        accumulator.code,
                        accumulator.name,
                        accumulator.path,
                        accumulator.registrationIds.size(),
                        accumulator.participantCount,
                        accumulator.checkedInCount,
                        accumulator.checkedOutCount))
                .toList();
    }

    private static class UnitAccumulator {

        private final UUID id;
        private final String code;
        private final String name;
        private final String path;

        private final Set<UUID> registrationIds = new LinkedHashSet<>();

        private long participantCount;
        private long checkedInCount;
        private long checkedOutCount;

        private UnitAccumulator(
                UUID id,
                String code,
                String name,
                String path) {
            this.id = id;
            this.code = code;
            this.name = name;
            this.path = path;
        }
    }
}
