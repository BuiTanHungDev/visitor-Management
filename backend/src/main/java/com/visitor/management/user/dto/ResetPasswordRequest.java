
package com.visitor.management.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResetPasswordRequest {

    @NotBlank(message = "Mật khẩu mới không được để trống")
    @Size(
        min = 8,
        max = 100,
        message = "Mật khẩu phải từ 8 đến 100 ký tự"
    )
    private String newPassword;
}
