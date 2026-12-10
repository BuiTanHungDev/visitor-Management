
package com.visitor.management.security.filter;

import com.visitor.management.security.repository.RevokedTokenRepository;
import com.visitor.management.security.service.AuthSessionService;
import com.visitor.management.security.service.JwtService;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.repository.UserRepository;

import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    private final UserRepository userRepository;

    private final RevokedTokenRepository revokedTokenRepository;

    private final AuthSessionService authSessionService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        final String authHeader =
                request.getHeader(HttpHeaders.AUTHORIZATION);

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        final String token = authHeader.substring(7);

        try {
            UUID userId = jwtService.extractUserId(token);

            UUID jti = jwtService.extractJti(token);

            // Kiểm tra Access Token đã bị thu hồi hay chưa.
            if (revokedTokenRepository.existsByJti(jti)) {
                rejectAuthentication();
                filterChain.doFilter(request, response);
                return;
            }

            // JWT mới bắt buộc phải có Session ID.
            UUID sessionId = jwtService.extractSessionId(token);

            // Kiểm tra phiên còn hiệu lực và chưa quá 10 phút idle.
            boolean sessionActive =
                    authSessionService.isAccessSessionActive(
                            sessionId,
                            userId
                    );

            if (!sessionActive) {
                rejectAuthentication();
                filterChain.doFilter(request, response);
                return;
            }

            if (SecurityContextHolder.getContext().getAuthentication() == null) {

                User user = userRepository
                        .findByIdWithRoles(userId)
                        .orElse(null);

                if (user != null
                        && "ACTIVE".equals(user.getStatus())
                        && jwtService.isTokenValid(token, userId)) {

                    var authorities = user.getUserRoles()
                            .stream()
                            .flatMap(userRole -> {

                                var role = userRole.getRole();

                                var roleAuthorities =
                                        java.util.stream.Stream.of(
                                                new SimpleGrantedAuthority(
                                                        "ROLE_" + role.getCode()
                                                )
                                        );

                                var permissionAuthorities =
                                        role.getRolePermissions()
                                                .stream()
                                                .map(rolePermission ->
                                                        new SimpleGrantedAuthority(
                                                                rolePermission
                                                                        .getPermission()
                                                                        .getCode()
                                                        )
                                                );

                                return java.util.stream.Stream.concat(
                                        roleAuthorities,
                                        permissionAuthorities
                                );
                            })
                            .collect(Collectors.toSet());

                    var authentication =
                            new UsernamePasswordAuthenticationToken(
                                    user,
                                    null,
                                    authorities
                            );

                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);

                } else {
                    rejectAuthentication();
                }
            }

        } catch (JwtException | IllegalArgumentException exception) {
            rejectAuthentication();
        }

        filterChain.doFilter(request, response);
    }

    private void rejectAuthentication() {
        SecurityContextHolder.clearContext();
    }
}
