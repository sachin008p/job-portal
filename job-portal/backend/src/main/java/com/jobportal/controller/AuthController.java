package com.jobportal.controller;
import com.jobportal.entity.User;
import com.jobportal.repo.UserRepository;
import com.jobportal.security.JwtUtil;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api/auth")
public class AuthController {
  record RegisterReq(@NotBlank String name, @NotBlank @Email String email, @Size(min=6) String password, @NotNull User.Role role) {}
  record LoginReq(@NotBlank String email, @NotBlank String password) {}
  record ProfileReq(@NotBlank String name, String skills) {}
  record PasswordReq(@NotBlank String currentPassword, @NotBlank @Size(min=6) String newPassword) {}
  private final UserRepository users; private final PasswordEncoder enc; private final JwtUtil jwt;
  public AuthController(UserRepository u, PasswordEncoder e, JwtUtil j){ users=u; enc=e; jwt=j; }

  @PostMapping("/register")
  public ResponseEntity<?> register(@Valid @RequestBody RegisterReq r){
    if (users.findByEmail(r.email()).isPresent()) return ResponseEntity.status(409).body(Map.of("error","Email already registered"));
    var u = new User(); u.setName(r.name()); u.setEmail(r.email()); u.setPassword(enc.encode(r.password())); u.setRole(r.role());
    users.save(u);
    return ResponseEntity.ok(response(u));
  }
  @PostMapping("/login")
  public ResponseEntity<?> login(@Valid @RequestBody LoginReq r){
    var u = users.findByEmail(r.email()).filter(x -> enc.matches(r.password(), x.getPassword())).orElse(null);
    if (u == null) return ResponseEntity.status(401).body(Map.of("error","Invalid email or password"));
    return ResponseEntity.ok(response(u));
  }
  @GetMapping("/me")
  public ResponseEntity<?> me(Authentication a){
    var u = users.findByEmail(a.getName()).orElse(null);
    return u == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(u);
  }
  @PutMapping("/me")
  public ResponseEntity<?> updateProfile(@Valid @RequestBody ProfileReq r, Authentication a){
    var u = users.findByEmail(a.getName()).orElseThrow();
    u.setName(r.name().trim());
    if (r.skills() != null) u.setSkills(r.skills().trim());
    users.save(u);
    return ResponseEntity.ok(u);
  }
  @PatchMapping("/password")
  public ResponseEntity<?> changePassword(@Valid @RequestBody PasswordReq r, Authentication a){
    var u = users.findByEmail(a.getName()).orElseThrow();
    if (!enc.matches(r.currentPassword(), u.getPassword())) return ResponseEntity.badRequest().body(Map.of("error","Current password is incorrect"));
    u.setPassword(enc.encode(r.newPassword()));
    users.save(u);
    return ResponseEntity.ok(Map.of("message","Password updated"));
  }
  private Map<String,Object> response(User u){
    return Map.of("token", jwt.generate(u.getEmail(), u.getRole().name()), "name", u.getName(), "role", u.getRole(), "skills", u.getSkills() == null ? "" : u.getSkills());
  }
}
