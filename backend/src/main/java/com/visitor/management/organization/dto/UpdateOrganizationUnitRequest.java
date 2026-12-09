package com.visitor.management.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class UpdateOrganizationUnitRequest {

    /**
     * Đơn vị cấp trên mới.
     * Null nếu chuyển thành đơn vị gốc.
     */
    private UUID parentUnitId;

    @NotBlank(message = "Mã đơn vị không được để trống")
    @Size(max = 50, message = "Mã đơn vị không được vượt quá 50 ký tự")
    private String unitCode;

    @NotBlank(message = "Tên đơn vị không được để trống")
    @Size(max = 150, message = "Tên đơn vị không được vượt quá 150 ký tự")
    private String unitName;

    @NotBlank(message = "Loại đơn vị không được để trống")
    @Size(max = 50, message = "Loại đơn vị không được vượt quá 50 ký tự")
    private String unitType;

    @Size(max = 255, message = "Mô tả không được vượt quá 255 ký tự")
    private String description;
}