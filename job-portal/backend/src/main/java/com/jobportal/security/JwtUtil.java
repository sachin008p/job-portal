package com.jobportal.security;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;
import javax.crypto.SecretKey;
import java.util.Date;
@Component
public class JwtUtil {
  private final SecretKey key = Keys.hmacShaKeyFor("change-this-secret-key-change-this-secret-key-123".getBytes());
  public String generate(String email, String role){
    return Jwts.builder().subject(email).claim("role",role).issuedAt(new Date())
      .expiration(new Date(System.currentTimeMillis()+86_400_000L)).signWith(key).compact();
  }
  public Claims parse(String t){ return Jwts.parser().verifyWith(key).build().parseSignedClaims(t).getPayload(); }
}
