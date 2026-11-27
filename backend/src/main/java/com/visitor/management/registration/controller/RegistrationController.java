
package com.visitor.management.registration.controller;

import com.visitor.management.registration.dto.CreateVisitRegistrationRequest;
import com.visitor.management.registration.dto.VisitRegistrationResponse;
import com.visitor.management.registration.service.VisitRegistrationService;

import com.visitor.management.user.entity.User;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.annotation.AuthenticationPrincipal;

import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/api/v1/registrations")
@RequiredArgsConstructor
public class RegistrationController {

    private final VisitRegistrationService registrationService;

    /**
     * Tạo đăng ký thăm khách ở trạng thái DRAFT.
     */
    @PostMapping
    public ResponseEntity<VisitRegistrationResponse> createDraft(
            @Valid @RequestBody CreateVisitRegistrationRequest request,
            @AuthenticationPrincipal User currentUser) {

        VisitRegistrationResponse response = registrationService.createDraft(request, currentUser);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Gửi đăng ký và nhận QR token.
     */
    @PostMapping("/{id}/submit")
    public ResponseEntity<VisitRegistrationResponse> submit(
            @PathVariable UUID id,
            @AuthenticationPrincipal User currentUser) {

        VisitRegistrationResponse response = registrationService.submit(id, currentUser);

        return ResponseEntity.ok(response);
    }

    /**
     * Cập nhật đăng ký thăm khách đang ở trạng thái DRAFT.
     */
    @PutMapping("/{id}")
    public ResponseEntity<VisitRegistrationResponse> updateDraft(
            @PathVariable UUID id,
            @Valid @RequestBody CreateVisitRegistrationRequest request,
            @AuthenticationPrincipal User currentUser) {

        VisitRegistrationResponse response = registrationService.updateDraft(id, request, currentUser);

        return ResponseEntity.ok(response);
    }

    /**
     * Lấy danh sách đăng ký của tôi.
     */
    @GetMapping("/my")
    public ResponseEntity<List<VisitRegistrationResponse>> getMyRegistrations(
            @AuthenticationPrincipal User currentUser) {

        List<VisitRegistrationResponse> response = registrationService.getMyRegistrations(currentUser);

        return ResponseEntity.ok(response);
    }

    /**
     * Xem chi tiết đăng ký của tôi.
     */
    @GetMapping("/{id}")
    public ResponseEntity<VisitRegistrationResponse> getMyRegistrationDetail(
            @PathVariable UUID id,
            @AuthenticationPrincipal User currentUser) {

        VisitRegistrationResponse response = registrationService.getMyRegistrationDetail(id, currentUser);

        return ResponseEntity.ok(response);
    }

}
