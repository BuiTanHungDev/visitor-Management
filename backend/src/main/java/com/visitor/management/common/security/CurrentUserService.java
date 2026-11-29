
package com.visitor.management.common.security;

import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CurrentUserService {

    /**
     * Lấy User đang đăng nhập.
     */
    public User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new IllegalStateException(
                    "Không xác định được người dùng đang đăng nhập.");
        }

        Object principal = authentication.getPrincipal();

        if (!(principal instanceof User user)) {
            throw new IllegalStateException(
                    "Thông tin người dùng đăng nhập không hợp lệ.");
        }

        return user;
    }

    /**
     * Lấy ID người dùng đang đăng nhập.
     */
    public UUID getCurrentUserId() {
        return getCurrentUser().getId();
    }
}
