
package com.visitor.management.registration.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class VerifyQrRequest {

    @NotBlank(message = "Mã QR không được để trống.")
    private String qrToken;
}
