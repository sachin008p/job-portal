package com.jobportal.security;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import javax.crypto.SecretKey;
import java.util.Date;
@Component
public class JwtUtil {
  private final SecretKey key;
  public JwtUtil(@Value("${app.jwt-secret}") String secret){
    this.key = Keys.hmacShaKeyFor(secret.getBytes());
  }
  public String generate(String email, String role){
    return Jwts.builder().subject(email).claim("role",role).issuedAt(new Date())
      .expiration(new Date(System.currentTimeMillis()+86_400_000L)).signWith(key).compact();
  }
  public Claims parse(String t){ return Jwts.parser().verifyWith(key).build().parseSignedClaims(t).getPayload(); }
}
