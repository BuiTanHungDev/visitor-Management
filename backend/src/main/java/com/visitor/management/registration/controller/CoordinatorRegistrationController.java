
package com.visitor.management.registration.controller;

import com.visitor.management.registration.dto.VisitRegistrationResponse;
import com.visitor.management.registration.service.VisitRegistrationService;
import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/coordinator/registrations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('COORDINATOR')")
public class CoordinatorRegistrationController {

    private final VisitRegistrationService registrationService;

    /**
     * Lấy danh sách đăng ký thăm khách thuộc phạm vi
     * các đơn vị được phân công cho Coordinator.
     */
    @GetMapping
    public ResponseEntity<List<VisitRegistrationResponse>> getRegistrations(
            @AuthenticationPrincipal User currentUser) {

        List<VisitRegistrationResponse> registrations =
                registrationService.getCoordinatorRegistrations(currentUser);

        return ResponseEntity.ok(registrations);
    }

    /**
     * Xem chi tiết một đăng ký trong phạm vi quản lý.
     */
    @GetMapping("/{registrationId}")
    public ResponseEntity<VisitRegistrationResponse> getRegistrationDetail(
            @PathVariable UUID registrationId,
            @AuthenticationPrincipal User currentUser) {

        VisitRegistrationResponse response =
                registrationService.getCoordinatorRegistrationDetail(
                        registrationId,
                        currentUser
                );

        return ResponseEntity.ok(response);
    }
}
