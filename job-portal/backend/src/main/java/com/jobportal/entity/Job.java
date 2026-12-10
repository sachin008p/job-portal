package com.jobportal.entity;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
@Data @Entity
public class Job {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  private String title;
  @Column(length=3000) private String description;
  private String location;
  private Integer salary;
  @ManyToOne private User recruiter;
  private LocalDateTime createdAt = LocalDateTime.now();
}
