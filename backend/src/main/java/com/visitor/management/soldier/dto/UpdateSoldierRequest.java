
package com.visitor.management.soldier.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

public record UpdateSoldierRequest(

        @NotBlank(message = "Họ và tên không được để trống.")
        @Size(max = 150, message = "Họ và tên không được vượt quá 150 ký tự.")
        String fullName,

        @Size(max = 100, message = "Cấp bậc không được vượt quá 100 ký tự.")
        String rankName,

        @Size(max = 150, message = "Chức vụ không được vượt quá 150 ký tự.")
        String positionTitle,

        LocalDate joinedAt,

        @NotNull(message = "Vui lòng chọn đơn vị.")
        UUID unitId

) {
}
