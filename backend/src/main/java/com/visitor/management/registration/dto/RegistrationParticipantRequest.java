
package com.visitor.management.registration.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
public class RegistrationParticipantRequest {

    @NotBlank(message = "Họ tên người đi cùng không được để trống.")
    @Size(max = 150, message = "Họ tên không được vượt quá 150 ký tự.")
    private String fullName;

    @NotNull(message = "Ngày sinh không được để trống.")
    @PastOrPresent(message = "Ngày sinh không hợp lệ.")
    private LocalDate dateOfBirth;

    @NotBlank(message = "Loại giấy tờ tùy thân không được để trống.")
    @Size(max = 30, message = "Loại giấy tờ không được vượt quá 30 ký tự.")
    private String identityDocumentType = "CCCD";

    @NotBlank(message = "Số CCCD không được để trống.")
    @Size(max = 50, message = "Số giấy tờ không được vượt quá 50 ký tự.")
    private String identityDocumentNumber;

    @NotBlank(message = "Mối quan hệ với quân nhân không được để trống.")
    @Size(max = 50, message = "Mối quan hệ không được vượt quá 50 ký tự.")
    private String relationshipType;

    @Size(max = 20, message = "Số điện thoại không được vượt quá 20 ký tự.")
    private String phone;

    @Size(max = 255, message = "Ghi chú không được vượt quá 255 ký tự.")
    private String notes;
}
