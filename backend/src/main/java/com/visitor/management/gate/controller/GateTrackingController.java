
package com.visitor.management.gate.controller;
import com.visitor.management.gate.dto.GateTrackingResponse;
import com.visitor.management.gate.service.GateTrackingService;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/gate")
@RequiredArgsConstructor
public class GateTrackingController {

    private final GateTrackingService gateTrackingService;

    @GetMapping("/tracking")
    @PreAuthorize("hasAuthority('GATE_VERIFY')")
    public ResponseEntity<GateTrackingResponse> getTracking(

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate,

            @RequestParam(required = false)
            String unitId,

            @RequestParam(defaultValue = "ALL")
            String status,

            @RequestParam(required = false)
            String keyword,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "10")
            int size
    ) {

        GateTrackingResponse response =
                gateTrackingService.getReport(
                        fromDate,
                        toDate,
                        unitId,
                        status,
                        keyword,
                        page,
                        size
                );

        return ResponseEntity.ok(response);
    }
}
