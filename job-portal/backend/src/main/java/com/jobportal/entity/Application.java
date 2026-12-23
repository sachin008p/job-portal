package com.jobportal.entity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
@Data @Entity
public class Application {
  public enum Status { APPLIED, SHORTLISTED, INTERVIEWING, HIRED, REJECTED }
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  @ManyToOne private Job job;
  @ManyToOne private User candidate;
  @JsonIgnore private String resumePath;
  @Column(length=1000) private String notes;
  private String interviewAt;
  private String interviewLink;
  @Enumerated(EnumType.STRING) private Status status = Status.APPLIED;
  private LocalDateTime appliedAt = LocalDateTime.now();
}
