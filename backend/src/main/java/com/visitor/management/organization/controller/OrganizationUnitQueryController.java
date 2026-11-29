
package com.visitor.management.organization.controller;

import com.visitor.management.organization.dto.OrganizationUnitTreeResponse;
import com.visitor.management.organization.service.OrganizationUnitQueryService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/organization-units")
@RequiredArgsConstructor
public class OrganizationUnitQueryController {

    private final OrganizationUnitQueryService organizationUnitQueryService;

    /**
     * Lấy danh sách đơn vị ACTIVE theo cấu trúc cây.
     */
    @GetMapping("/tree")
    @PreAuthorize("hasAuthority('REGISTRATION_CREATE')")
    public ResponseEntity<List<OrganizationUnitTreeResponse>> getOrganizationUnitTree() {

        return ResponseEntity.ok(
                organizationUnitQueryService.getOrganizationUnitTree());
    }
}
