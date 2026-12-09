
package com.visitor.management.soldier.controller;

import com.visitor.management.soldier.dto.AvailableSoldierPageResponse;
import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.dto.CreateSoldierRequest;
import com.visitor.management.soldier.dto.SoldierManagementUnitResponse;
import com.visitor.management.soldier.dto.UpdateSoldierRequest;
import com.visitor.management.soldier.service.SoldierQueryService;
import com.visitor.management.soldier.service.SoldierCreateService;
import com.visitor.management.soldier.service.SoldierUpdateService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/soldiers")
@RequiredArgsConstructor
public class SoldierManagementController {

    private final SoldierCreateService soldierCreateService;
    private final SoldierUpdateService soldierUpdateService;
    private final SoldierQueryService soldierQueryService;

    /**
     * Danh sách quân nhân dành cho trang quản lý.
     */
    @GetMapping("/management")
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('SOLDIER_VIEW')")
    public ResponseEntity<AvailableSoldierPageResponse> getManagedSoldiers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String rankName,
            @RequestParam(required = false) String positionTitle,
            @RequestParam(required = false) UUID unitId,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                soldierQueryService.getManagedSoldiers(
                        keyword,
                        rankName,
                        positionTitle,
                        unitId,
                        status,
                        page,
                        size));
    }

    /**
     * Danh sách đơn vị thuộc Trung đoàn 95
     * phục vụ bộ lọc trang quản lý quân nhân.
     */
    @GetMapping("/management/units")
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('SOLDIER_VIEW')")
    public ResponseEntity<List<SoldierManagementUnitResponse>> getManagedUnits() {

        return ResponseEntity.ok(
                soldierQueryService.getManagedUnits());
    }

    /**
     * Tạo quân nhân.
     */
    @PostMapping
    @PreAuthorize("hasAuthority('SOLDIER_CREATE')")
    public ResponseEntity<AvailableSoldierResponse> createSoldier(
            @Valid @RequestBody CreateSoldierRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(soldierCreateService.createSoldier(request));
    }

    /**
     * Cập nhật quân nhân.
     */
    @PutMapping("/{soldierId}")
    @PreAuthorize("hasAuthority('SOLDIER_UPDATE')")
    public ResponseEntity<AvailableSoldierResponse> updateSoldier(
            @PathVariable UUID soldierId,
            @Valid @RequestBody UpdateSoldierRequest request) {

        return ResponseEntity.ok(
                soldierUpdateService.updateSoldier(soldierId, request));
    }


/**
 * Danh sách quân nhân ACTIVE dành cho thân nhân đăng ký thăm.
 */
@GetMapping("/available-for-visit")
@PreAuthorize("isAuthenticated()")
public ResponseEntity<AvailableSoldierPageResponse> getAvailableSoldiers(
        @RequestParam(required = false) String keyword,
        @RequestParam(required = false) String rankName,
        @RequestParam(required = false) String positionTitle,
        @RequestParam(required = false) UUID unitId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {

    return ResponseEntity.ok(
            soldierQueryService.getAvailableSoldiers(
                    null,
                    keyword,
                    rankName,
                    positionTitle,
                    unitId,
                    page,
                    size));
}

}
