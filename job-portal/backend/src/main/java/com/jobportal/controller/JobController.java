package com.jobportal.controller;
import com.jobportal.entity.*;
import com.jobportal.repo.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/jobs")
public class JobController {
  record JobReq(@NotBlank String title, String companyName, @NotBlank String description, @NotBlank String location, @Positive Integer salary, Job.WorkMode workMode, Job.JobType jobType, String skills) {}
  private final JobRepository jobs; private final UserRepository users; private final ApplicationRepository apps;
  public JobController(JobRepository j, UserRepository u, ApplicationRepository a){ jobs=j; users=u; apps=a; }

  @GetMapping
  public Page<Job> list(@RequestParam(defaultValue="") String keyword, @RequestParam(defaultValue="") String location,
                        @RequestParam(required=false) Integer minSalary,
                        @RequestParam(required=false) Job.WorkMode workMode,
                        @RequestParam(required=false) Job.JobType jobType,
                        @RequestParam(defaultValue="newest") String sort,
                        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="6") int size){
    Sort s = switch (sort) {
      case "salary_desc" -> Sort.by("salary").descending().and(Sort.by("createdAt").descending());
      case "salary_asc" -> Sort.by("salary").ascending().and(Sort.by("createdAt").descending());
      default -> Sort.by("createdAt").descending();
    };
    return jobs.search(keyword, location, minSalary, workMode, jobType, PageRequest.of(page, size, s));
  }
  @GetMapping("/my") @PreAuthorize("hasRole('RECRUITER')")
  public List<Job> mine(Authentication a){ return jobs.findByRecruiterEmailOrderByCreatedAtDesc(a.getName()); }

  @GetMapping("/{id}")
  public ResponseEntity<Job> get(@PathVariable Long id){ return jobs.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build()); }

  @PostMapping @PreAuthorize("hasRole('RECRUITER')")
  public Job create(@Valid @RequestBody JobReq r, Authentication a){
    var j = new Job(); fill(j, r); j.setRecruiter(users.findByEmail(a.getName()).orElseThrow()); return jobs.save(j);
  }
  @PutMapping("/{id}") @PreAuthorize("hasRole('RECRUITER')")
  public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody JobReq r, Authentication a){
    var j = jobs.findById(id).orElse(null);
    if (j == null) return ResponseEntity.notFound().build();
    if (!j.getRecruiter().getEmail().equals(a.getName())) return ResponseEntity.status(403).build();
    fill(j, r); return ResponseEntity.ok(jobs.save(j));
  }
  @DeleteMapping("/{id}") @PreAuthorize("hasRole('RECRUITER')") @Transactional
  public ResponseEntity<?> delete(@PathVariable Long id, Authentication a){
    var j = jobs.findById(id).orElse(null);
    if (j == null) return ResponseEntity.notFound().build();
    if (!j.getRecruiter().getEmail().equals(a.getName())) return ResponseEntity.status(403).build();
    apps.deleteByJobId(id);
    jobs.delete(j); return ResponseEntity.noContent().build();
  }
  private void fill(Job j, JobReq r){
    j.setTitle(r.title());
    j.setCompanyName(r.companyName() == null ? null : r.companyName().trim());
    j.setDescription(r.description());
    j.setLocation(r.location());
    j.setSalary(r.salary());
    j.setWorkMode(r.workMode() != null ? r.workMode() : Job.WorkMode.ONSITE);
    j.setJobType(r.jobType() != null ? r.jobType() : Job.JobType.FULL_TIME);
    j.setSkills(r.skills() == null ? null : r.skills().trim());
  }
}
