package com.web2.backend.service;

import com.web2.backend.dto.AuthRequest;
import com.web2.backend.dto.AuthResponse;
import com.web2.backend.dto.RegisterRequest;
import com.web2.backend.dto.UserView;
import com.web2.backend.model.RoleEntity;
import com.web2.backend.model.UserAccount;
import com.web2.backend.repository.RoleRepository;
import com.web2.backend.repository.UserAccountRepository;
import com.web2.backend.security.JwtService;
import com.web2.backend.util.PrefixedIdGenerator;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
@Transactional
public class AuthService {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$", Pattern.CASE_INSENSITIVE);

    private final UserAccountRepository userAccountRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserViewMapper userViewMapper;

    public AuthService(
            UserAccountRepository userAccountRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            UserViewMapper userViewMapper
    ) {
        this.userAccountRepository = userAccountRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userViewMapper = userViewMapper;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        UserAccount user = findByIdentifier(request.identifier())
                .orElseThrow(() -> new BadCredentialsException("Sai email, số điện thoại hoặc mật khẩu."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Sai email, số điện thoại hoặc mật khẩu.");
        }

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new BadCredentialsException("Tài khoản chưa được kích hoạt hoặc đã bị khóa.");
        }

        return buildAuthResponse(user);
    }

    public AuthResponse register(RegisterRequest request) {
        String name = normalize(request.name());
        String contact = normalize(request.contact());
        String password = request.password() == null ? "" : request.password().trim();

        if (name.isBlank()) {
            throw new BadCredentialsException("Tên khách hàng không được để trống.");
        }
        if (contact.isBlank()) {
            throw new BadCredentialsException("Vui lòng nhập email hoặc số điện thoại.");
        }
        if (password.length() < 8) {
            throw new BadCredentialsException("Mật khẩu phải có ít nhất 8 ký tự.");
        }

        boolean isEmail = EMAIL_PATTERN.matcher(contact).matches();
        String normalizedPhone = isEmail ? "" : normalizePhone(contact);
        if (!isEmail && normalizedPhone.isBlank()) {
            throw new BadCredentialsException("Thông tin liên hệ phải là email hợp lệ hoặc số điện thoại.");
        }

        String email = isEmail ? contact.toLowerCase(Locale.ROOT) : buildPhoneEmail(normalizedPhone);
        String phone = isEmail ? "" : normalizedPhone;

        if (userAccountRepository.existsByEmailIgnoreCase(email)) {
            throw new BadCredentialsException(
                    isEmail ? "Email này đã được sử dụng." : "Số điện thoại này đã được sử dụng."
            );
        }
        if (!phone.isBlank() && userAccountRepository.existsByPhone(phone)) {
            throw new BadCredentialsException("Số điện thoại này đã được sử dụng.");
        }

        RoleEntity customerRole = roleRepository.findByCode("CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy vai trò CUSTOMER."));

        UserAccount user = new UserAccount();
        user.setId(PrefixedIdGenerator.nextPrefixedId(
                "U",
                userAccountRepository.findAll().stream().map(UserAccount::getId).toList()
        ));
        user.setUsername(generateUniqueUsername(name, isEmail ? email : phone));
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setName(name);
        user.setEmail(email);
        user.setPhone(phone);
        user.setAddress("");
        user.setStatus("ACTIVE");
        user.setLoyaltyPoints(0);
        user.setRoles(new LinkedHashSet<>());
        user.getRoles().add(customerRole);

        UserAccount savedUser = userAccountRepository.save(user);
        return buildAuthResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public UserView currentUser(String userId) {
        return userViewMapper.toView(loadUser(userId));
    }

    @Transactional(readOnly = true)
    public UserAccount loadUser(String userId) {
        return userAccountRepository.findById(userId)
                .orElseThrow(() -> new BadCredentialsException("Không tìm thấy người dùng."));
    }

    private AuthResponse buildAuthResponse(UserAccount user) {
        UserView userView = userViewMapper.toView(user);
        return new AuthResponse(jwtService.generateToken(user), userView, userView.roles(), userView.permissions());
    }

    private Optional<UserAccount> findByIdentifier(String identifier) {
        String normalizedIdentifier = normalize(identifier);
        if (normalizedIdentifier.isBlank()) {
            return Optional.empty();
        }

        return userAccountRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(normalizedIdentifier, normalizedIdentifier)
                .or(() -> userAccountRepository.findFirstByPhone(normalizePhone(normalizedIdentifier)));
    }

    private String generateUniqueUsername(String name, String seed) {
        String base = slugify(seed);
        if (base.isBlank()) {
            base = slugify(name);
        }
        if (base.isBlank()) {
            base = "khachhang";
        }
        if (base.length() > 24) {
            base = base.substring(0, 24);
        }

        String candidate = base;
        int counter = 1;
        while (userAccountRepository.existsByUsernameIgnoreCase(candidate)) {
            String suffix = String.valueOf(counter++);
            int maxLength = Math.max(1, 24 - suffix.length());
            candidate = (base.length() > maxLength ? base.substring(0, maxLength) : base) + suffix;
        }
        return candidate;
    }

    private String slugify(String value) {
        if (value == null) {
            return "";
        }

        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "");
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim();
    }

    private String normalizePhone(String value) {
        if (value == null) {
            return "";
        }
        return value.replaceAll("[^0-9+]", "");
    }

    private String buildPhoneEmail(String phone) {
        return "phone" + phone.replace("+", "") + "@customer.local";
    }
}
