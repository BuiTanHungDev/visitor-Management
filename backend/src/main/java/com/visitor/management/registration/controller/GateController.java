
package com.visitor.management.registration.controller;

import com.visitor.management.registration.dto.VerifyQrRequest;
import com.visitor.management.registration.dto.VerifyQrResponse;
import com.visitor.management.registration.service.GateVerificationService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/gate")
@RequiredArgsConstructor
public class GateController {

    private final GateVerificationService gateVerificationService;

    @PostMapping("/verify-qr")
    @PreAuthorize("hasAuthority('GATE_VERIFY')")
    public ResponseEntity<VerifyQrResponse> verifyQr(
            @Valid @RequestBody VerifyQrRequest request) {

        VerifyQrResponse response = gateVerificationService.verifyQr(
                request.getQrToken()
        );

        return ResponseEntity.ok(response);
    }
}
