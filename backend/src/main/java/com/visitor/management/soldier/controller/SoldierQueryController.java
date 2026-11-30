
package com.visitor.management.soldier.controller;

import com.visitor.management.soldier.dto.AvailableSoldierPageResponse;
import com.visitor.management.soldier.service.SoldierQueryService;
import com.visitor.management.user.entity.User;
import com.visitor.management.visitor.dto.RelatedVisitorResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/soldiers")
@RequiredArgsConstructor
public class SoldierQueryController {

    private final SoldierQueryService soldierQueryService;

    /**
     * Tìm kiếm và phân trang quân nhân mà thân nhân
     * hiện tại có thể đăng ký thăm.
     */
    @GetMapping("/available-for-visit")
    @PreAuthorize("hasAuthority('REGISTRATION_CREATE')")
    public ResponseEntity<AvailableSoldierPageResponse> getAvailableSoldiers(

            @AuthenticationPrincipal User currentUser,

            @RequestParam(required = false) String keyword,

            @RequestParam(required = false) String rankName,

            @RequestParam(required = false) String positionTitle,

            @RequestParam(required = false) UUID unitId,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "20") int size

    ) {

        return ResponseEntity.ok(
                soldierQueryService.getAvailableSoldiers(
                        currentUser,
                        keyword,
                        rankName,
                        positionTitle,
                        unitId,
                        page,
                        size
                )
        );
    }

    /**
     * Danh sách thân nhân có quan hệ ACTIVE
     * với quân nhân được chọn.
     */
    @GetMapping("/{soldierId}/related-visitors")
    @PreAuthorize("hasAuthority('REGISTRATION_CREATE')")
    public ResponseEntity<List<RelatedVisitorResponse>> getRelatedVisitors(
            @PathVariable UUID soldierId,
            @AuthenticationPrincipal User currentUser
    ) {

        return ResponseEntity.ok(
                soldierQueryService.getRelatedVisitors(
                        soldierId,
                        currentUser
                )
        );
    }
}
