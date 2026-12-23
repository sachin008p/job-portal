package com.jobportal.entity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
@Data @Entity @Table(name="users")
public class User {
  public enum Role { RECRUITER, CANDIDATE }
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  private String name;
  @Column(unique=true) private String email;
  @JsonIgnore private String password;
  @Enumerated(EnumType.STRING) private Role role;
  @Column(length=500) private String skills;
}
