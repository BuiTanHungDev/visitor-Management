
package com.visitor.management.user.controller;

import com.visitor.management.user.dto.PermissionResponse;
import com.visitor.management.user.dto.RoleResponse;
import com.visitor.management.user.service.RoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/roles")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class RoleManagementController {

    private final RoleService roleService;

    @GetMapping
    public ResponseEntity<List<RoleResponse>> getAllRoles() {
        return ResponseEntity.ok(roleService.getAllRoles());
    }

    @GetMapping("/permissions")
    public ResponseEntity<List<PermissionResponse>> getAllPermissions() {
        return ResponseEntity.ok(roleService.getAllPermissions());
    }

    @GetMapping("/{roleId}/permissions")
    public ResponseEntity<List<PermissionResponse>> getRolePermissions(
            @PathVariable UUID roleId
    ) {
        return ResponseEntity.ok(roleService.getRolePermissions(roleId));
    }
}
