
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
public class RegistrationParticipantRequest {

    @NotNull(message = "ID thân nhân tham gia không được để trống.")
    private UUID visitorId;

    private Boolean representative = false;

    @Size(max = 255, message = "Ghi chú không được vượt quá 255 ký tự.")
    private String notes;
}
