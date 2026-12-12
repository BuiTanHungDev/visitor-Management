
package com.visitor.management.registration.controller;

import com.visitor.management.registration.dto.CreateVisitRegistrationRequest;
import com.visitor.management.registration.dto.RejectRegistrationRequest;
import com.visitor.management.registration.dto.VisitRegistrationResponse;
import com.visitor.management.registration.service.VisitRegistrationService;
import com.visitor.management.user.entity.User;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import org.springframework.security.core.Authentication;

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

                return ResponseEntity.status(HttpStatus.CREATED).body(response);
        }

        /**
         * Gửi đăng ký để chờ cán bộ tiếp nhận.
         * Chưa cấp QR ở trạng thái SUBMITTED.
         */
        @PostMapping("/{id}/submit")
        public ResponseEntity<VisitRegistrationResponse> submit(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal User currentUser) {

                VisitRegistrationResponse response = registrationService.submit(id, currentUser);

                return ResponseEntity.ok(response);
        }

        /**
         * Cập nhật đăng ký thăm khách.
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
         * Danh sách hồ sơ đang chờ tiếp nhận hoặc đang được xử lý.
         */
        @GetMapping("/pending-review")
        @PreAuthorize("hasAuthority('REGISTRATION_REVIEW')")
        public ResponseEntity<List<VisitRegistrationResponse>> getRegistrationsForVerification() {

                List<VisitRegistrationResponse> response = registrationService.getRegistrationsForVerification();

                return ResponseEntity.ok(response);
        }

        /**
         * Danh sách hồ sơ đã xác minh,
         * đang chờ chỉ huy phê duyệt hoặc từ chối.
         * Chỉ lấy hồ sơ VERIFIED.
         */
        @GetMapping("/pending-approval")
        @PreAuthorize("hasAnyAuthority('APPROVAL_APPROVE', 'APPROVAL_REJECT')")
        public ResponseEntity<List<VisitRegistrationResponse>> getRegistrationsForApproval() {

                List<VisitRegistrationResponse> response = registrationService.getRegistrationsForApproval();

                return ResponseEntity.ok(response);
        }

        /**
         * Cán bộ tiếp nhận hồ sơ.
         * SUBMITTED -> UNDER_REVIEW
         */
        @PostMapping("/{id}/start-review")
        @PreAuthorize("hasAuthority('REGISTRATION_REVIEW')")
        public ResponseEntity<VisitRegistrationResponse> startVerification(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal User currentUser) {

                VisitRegistrationResponse response = registrationService.startVerification(id, currentUser);

                return ResponseEntity.ok(response);
        }

        /**
         * Trả hồ sơ cho thân nhân bổ sung hoặc chỉnh sửa.
         * UNDER_REVIEW -> RETURNED
         */
        /**
         * Trả hồ sơ cho thân nhân bổ sung hoặc chỉnh sửa.
         * UNDER_REVIEW -> RETURNED
         *
         * Ghi nhận cán bộ trả hồ sơ và thời điểm trả.
         */
        @PostMapping("/{id}/return")
        @PreAuthorize("hasAuthority('REGISTRATION_REVIEW')")
        public ResponseEntity<VisitRegistrationResponse> returnForCorrection(
                        @PathVariable UUID id,
                        @RequestParam String reason,
                        @AuthenticationPrincipal User currentUser) {

                VisitRegistrationResponse response = registrationService.returnForCorrection(
                                id,
                                currentUser,
                                reason);

                return ResponseEntity.ok(response);
        }

        /**
         * Cán bộ tiếp nhận xác minh hồ sơ đạt yêu cầu.
         * UNDER_REVIEW -> VERIFIED
         */
        @PostMapping("/{id}/verify")
        @PreAuthorize("hasAuthority('REGISTRATION_VERIFY')")
        public ResponseEntity<VisitRegistrationResponse> verifyRegistration(
                        @PathVariable UUID id,
                        @RequestParam(required = false) String verificationNotes,
                        @AuthenticationPrincipal User currentUser) {

                VisitRegistrationResponse response = registrationService.verifyRegistration(
                                id,
                                currentUser,
                                verificationNotes);

                return ResponseEntity.ok(response);
        }

        /**
         * Xem chi tiết hồ sơ dành cho cán bộ tiếp nhận.
         */
        @GetMapping("/{id}/review")
        @PreAuthorize("hasAuthority('REGISTRATION_REVIEW')")
        public ResponseEntity<VisitRegistrationResponse> getRegistrationDetailForReview(
                        @PathVariable UUID id) {

                VisitRegistrationResponse response = registrationService.getRegistrationDetailForReview(id);

                return ResponseEntity.ok(response);
        }

        /**
         * Xem chi tiết hồ sơ đăng ký.
         *
         * ADMIN: được xem mọi hồ sơ.
         * REGISTRATION_REVIEW: được xem hồ sơ phục vụ xét duyệt.
         * RELATIVE: chỉ được xem hồ sơ do mình đăng ký.
         */
        @GetMapping("/{id}")
        @PreAuthorize("hasRole('ADMIN') or " +
                        "hasAuthority('REGISTRATION_REVIEW') or " +
                        "hasAuthority('REGISTRATION_VERIFY') or " +
                        "hasAuthority('APPROVAL_APPROVE') or " +
                        "hasAuthority('APPROVAL_REJECT') or " +
                        "hasAuthority('ROLE_RELATIVE')")
        public ResponseEntity<VisitRegistrationResponse> getRegistrationDetail(
                        @PathVariable UUID id,
                        @AuthenticationPrincipal User currentUser,
                        Authentication authentication) {

                VisitRegistrationResponse response;

                boolean isAdmin = authentication.getAuthorities()
                                .stream()
                                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));

                boolean canReview = authentication.getAuthorities()
                                .stream()
                                .anyMatch(authority -> authority.getAuthority().equals("REGISTRATION_REVIEW")
                                                || authority.getAuthority().equals("REGISTRATION_VERIFY")
                                                || authority.getAuthority().equals("APPROVAL_APPROVE")
                                                || authority.getAuthority().equals("APPROVAL_REJECT"));

                if (isAdmin || canReview) {
                        response = registrationService.getRegistrationDetailForReview(id);
                } else {
                        response = registrationService.getMyRegistrationDetail(id, currentUser);
                }

                return ResponseEntity.ok(response);
        }

        /**
         * Phê duyệt đăng ký đã được xác minh.
         * VERIFIED -> APPROVED
         * QR token chỉ được cấp sau khi phê duyệt thành công.
         */
        @PostMapping("/{id}/approve")
        @PreAuthorize("hasAuthority('APPROVAL_APPROVE')")
        public ResponseEntity<VisitRegistrationResponse> approveRegistration(
                        @PathVariable UUID id,
                        @RequestParam(required = false) String approvalNotes,
                        @AuthenticationPrincipal User currentUser) {

                VisitRegistrationResponse response = registrationService.approveRegistration(
                                id,
                                currentUser,
                                approvalNotes);

                return ResponseEntity.ok(response);
        }

        /**
         * Từ chối đăng ký đã được xác minh.
         * VERIFIED -> REJECTED
         */
        @PostMapping("/{id}/reject")
        @PreAuthorize("hasAuthority('APPROVAL_REJECT')")
        public ResponseEntity<VisitRegistrationResponse> rejectRegistration(
                        @PathVariable UUID id,
                        @Valid @RequestBody RejectRegistrationRequest request,
                        @AuthenticationPrincipal User currentUser) {

                VisitRegistrationResponse response = registrationService.rejectRegistration(
                                id,
                                currentUser,
                                request.getReason());

                return ResponseEntity.ok(response);
        }

        /**
         * Lấy toàn bộ hồ sơ đăng ký dành cho cán bộ có quyền tiếp nhận.
         */
        @GetMapping("/all")
        @PreAuthorize("hasAuthority('REGISTRATION_REVIEW')")
        public ResponseEntity<List<VisitRegistrationResponse>> getAllRegistrations() {

                List<VisitRegistrationResponse> response = registrationService.getAllRegistrations();

                return ResponseEntity.ok(response);
        }
}
