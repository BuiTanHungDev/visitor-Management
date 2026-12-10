
package com.visitor.management.organization.controller;

import com.visitor.management.organization.dto.CreateOrganizationUnitRequest;
import com.visitor.management.organization.dto.UpdateOrganizationUnitRequest;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.service.OrganizationUnitManagementQueryService;
import com.visitor.management.organization.service.OrganizationUnitManagementService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/organization-units")
@RequiredArgsConstructor
public class OrganizationUnitManagementController {

        private final OrganizationUnitManagementService managementService;
        private final OrganizationUnitManagementQueryService managementQueryService;

        /**
         * Lấy cây quản lý đơn vị, bao gồm ACTIVE và INACTIVE.
         */
        @GetMapping("/management-tree")
        @PreAuthorize("hasAuthority('ORGANIZATION_VIEW')")
        public ResponseEntity<?> getManagementTree() {
                return ResponseEntity.ok(
                                managementQueryService.getManagementTree());
        }

        /**
         * Tạo đơn vị mới.
         */
        @PostMapping
        @PreAuthorize("hasAuthority('ORGANIZATION_CREATE')")
        public ResponseEntity<Map<String, Object>> createOrganizationUnit(
                        @Valid @RequestBody CreateOrganizationUnitRequest request) {
                OrganizationUnit unit = managementService.createOrganizationUnit(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(buildResponse(unit, "Tạo đơn vị thành công"));
        }

        /**
         * Cập nhật thông tin hoặc chuyển vị trí đơn vị.
         */
        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('ORGANIZATION_UPDATE')")
        public ResponseEntity<Map<String, Object>> updateOrganizationUnit(
                        @PathVariable UUID id,
                        @Valid @RequestBody UpdateOrganizationUnitRequest request) {
                OrganizationUnit unit = managementService.updateOrganizationUnit(id, request);

                return ResponseEntity.ok(
                                buildResponse(unit, "Cập nhật đơn vị thành công"));
        }

        /**
         * Ngừng hoạt động đơn vị.
         */
        @PatchMapping("/{id}/deactivate")
        @PreAuthorize("hasAuthority('ORGANIZATION_UPDATE')")
        public ResponseEntity<Map<String, Object>> deactivateOrganizationUnit(
                        @PathVariable UUID id) {
                OrganizationUnit unit = managementService.deactivateOrganizationUnit(id);

                return ResponseEntity.ok(
                                buildResponse(unit, "Ngừng hoạt động đơn vị thành công"));
        }

        /**
         * Kích hoạt lại đơn vị.
         */
        @PatchMapping("/{id}/activate")
        @PreAuthorize("hasAuthority('ORGANIZATION_UPDATE')")
        public ResponseEntity<Map<String, Object>> activateOrganizationUnit(
                        @PathVariable UUID id) {
                OrganizationUnit unit = managementService.activateOrganizationUnit(id);

                return ResponseEntity.ok(
                                buildResponse(unit, "Kích hoạt đơn vị thành công"));
        }

        /**
         * Xóa vật lý đơn vị.
         */
        @DeleteMapping("/{id}")
        @PreAuthorize("hasAuthority('ORGANIZATION_UPDATE')")
        public ResponseEntity<Map<String, Object>> deleteOrganizationUnit(
                        @PathVariable UUID id) {
                managementService.deleteOrganizationUnit(id);

                Map<String, Object> response = new LinkedHashMap<>();
                response.put("message", "Xóa đơn vị thành công");
                response.put("unitId", id);

                return ResponseEntity.ok(response);
        }

        private Map<String, Object> buildResponse(
                        OrganizationUnit unit,
                        String message) {
                Map<String, Object> response = new LinkedHashMap<>();

                response.put("message", message);
                response.put("unitId", unit.getId());
                response.put(
                                "parentUnitId",
                                unit.getParentUnit() != null
                                                ? unit.getParentUnit().getId()
                                                : null);
                response.put("unitCode", unit.getUnitCode());
                response.put("unitName", unit.getUnitName());
                response.put("unitType", unit.getUnitType());
                response.put("description", unit.getDescription());
                response.put("status", unit.getStatus());

                return response;
        }
}
