package com.jobportal.entity;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
@Data @Entity
public class Application {
  public enum Status { APPLIED, SHORTLISTED, REJECTED }
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  @ManyToOne private Job job;
  @ManyToOne private User candidate;
  private String resumePath;
  @Enumerated(EnumType.STRING) private Status status = Status.APPLIED;
  private LocalDateTime appliedAt = LocalDateTime.now();
}
