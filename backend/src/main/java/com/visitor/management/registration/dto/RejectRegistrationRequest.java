
package com.visitor.management.registration.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RejectRegistrationRequest {

    @NotBlank(message = "Lý do từ chối đăng ký không được để trống.")
    @Size(max = 2000, message = "Lý do từ chối không được vượt quá 2000 ký tự.")
    private String reason;
}
