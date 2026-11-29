
package com.visitor.management.registration.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class CheckInRequest {

    /**
     * ID người tham gia đăng ký cần ghi nhận đến cổng.
     */
    @NotNull(message = "ID người tham gia không được để trống.")
    private UUID participantId;

    /**
     * Ghi chú của cán bộ cổng khi tiếp nhận.
     */
    @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự.")
    private String notes;
}
