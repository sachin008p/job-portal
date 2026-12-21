package com.jobportal.entity;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
@Data @Entity
public class Job {
  public enum WorkMode { ONSITE, REMOTE, HYBRID }
  public enum JobType { FULL_TIME, PART_TIME, CONTRACT, INTERNSHIP }
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  private String title;
  private String companyName;
  @Column(length=3000) private String description;
  private String location;
  private Integer salary;
  @Enumerated(EnumType.STRING) private WorkMode workMode = WorkMode.ONSITE;
  @Enumerated(EnumType.STRING) private JobType jobType = JobType.FULL_TIME;
  @ManyToOne @JsonIgnoreProperties({"email"}) private User recruiter;
  private LocalDateTime createdAt = LocalDateTime.now();
}
