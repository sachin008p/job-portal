package com.jobportal.controller;
import com.jobportal.entity.*;
import com.jobportal.repo.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/jobs")
public class JobController {
  record JobReq(@NotBlank String title, @NotBlank String description, @NotBlank String location, @Positive Integer salary) {}
  private final JobRepository jobs; private final UserRepository users;
  public JobController(JobRepository j, UserRepository u){ jobs=j; users=u; }

  @GetMapping
  public Page<Job> list(@RequestParam(defaultValue="") String keyword, @RequestParam(defaultValue="") String location,
                        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="6") int size){
    return jobs.search(keyword, location, PageRequest.of(page, size, Sort.by("createdAt").descending()));
  }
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
  @DeleteMapping("/{id}") @PreAuthorize("hasRole('RECRUITER')")
  public ResponseEntity<?> delete(@PathVariable Long id, Authentication a){
    var j = jobs.findById(id).orElse(null);
    if (j == null) return ResponseEntity.notFound().build();
    if (!j.getRecruiter().getEmail().equals(a.getName())) return ResponseEntity.status(403).build();
    jobs.delete(j); return ResponseEntity.noContent().build();
  }
  private void fill(Job j, JobReq r){ j.setTitle(r.title()); j.setDescription(r.description()); j.setLocation(r.location()); j.setSalary(r.salary()); }
}
