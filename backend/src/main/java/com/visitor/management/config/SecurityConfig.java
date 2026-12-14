package com.visitor.management.config;

import com.visitor.management.security.filter.JwtAuthenticationFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;

        @Value("${app.cors.allowed-origins:}")
        private String appCorsAllowedOrigins;

        public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        }

        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder(12);
        }

        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http)
                        throws Exception {

                http
                                // API sử dụng JWT nên không cần CSRF.
                                .csrf(AbstractHttpConfigurer::disable)

                                // Cấu hình CORS.
                                .cors(cors -> cors.configurationSource(corsConfigurationSource()))

                                // Không sử dụng HTTP Session.
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                                // Tắt các cơ chế xác thực mặc định.
                                .formLogin(AbstractHttpConfigurer::disable)
                                .httpBasic(AbstractHttpConfigurer::disable)
                                .logout(AbstractHttpConfigurer::disable)

                                // Quy định quyền truy cập.
                                .authorizeHttpRequests(auth -> auth
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/auth/register",
                                                                "/api/v1/auth/login",
                                                                "/api/v1/auth/refresh",
                                                                "/api/v1/auth/otp/request",
                                                                "/api/v1/auth/otp/verify")
                                                .permitAll()
                                                .anyRequest().authenticated())

                                // Xử lý lỗi xác thực và phân quyền.
                                .exceptionHandling(exceptions -> exceptions
                                                .authenticationEntryPoint(
                                                                (request, response, exception) -> response
                                                                                .sendError(401, "Unauthorized"))
                                                .accessDeniedHandler(
                                                                (request, response, exception) -> response
                                                                                .sendError(403, "Forbidden")))

                                // Đưa JWT Filter vào Spring Security Filter Chain.
                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }

        /**
         * Ngăn Spring Boot đăng ký JWT Filter thêm một lần
         * ở Servlet Container bên ngoài Spring Security.
         */
        @Bean
        public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration(
                        JwtAuthenticationFilter filter) {

                FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>();

                registration.setFilter(filter);
                registration.setEnabled(false);

                return registration;
        }

        /**
         * Cấu hình CORS cho local, LAN và origin cấu hình qua APP_CORS_ALLOWED_ORIGINS.
         */
        @Bean
        public CorsConfigurationSource corsConfigurationSource() {
                CorsConfiguration configuration = new CorsConfiguration();

                List<String> origins = new ArrayList<>(List.of(
                                "http://localhost:5173",
                                "https://localhost:5173",
                                "https://192.168.1.105:5173",
                                "https://10.89.211.82:5173",
                                "https://10.23.124.82:5173"));

                if (appCorsAllowedOrigins != null && !appCorsAllowedOrigins.isBlank()) {
                        Arrays.stream(appCorsAllowedOrigins.split(","))
                                        .map(String::trim)
                                        .map(origin -> origin.endsWith("/")
                                                        ? origin.substring(0, origin.length() - 1)
                                                        : origin)
                                        .filter(origin -> !origin.isEmpty())
                                        .filter(origin -> !origins.contains(origin))
                                        .forEach(origins::add);
                }

                configuration.setAllowedOrigins(origins);

                configuration.setAllowedMethods(List.of(
                                "GET",
                                "POST",
                                "PUT",
                                "PATCH",
                                "DELETE",
                                "OPTIONS"));

                configuration.setAllowedHeaders(List.of(
                                "Authorization",
                                "Content-Type",
                                "Accept"));

                // Cho phép trình duyệt gửi HttpOnly Cookie.
                configuration.setAllowCredentials(true);

                configuration.setMaxAge(3600L);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

                source.registerCorsConfiguration("/**", configuration);

                return source;
        }
}