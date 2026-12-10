package com.jobportal.controller;
import com.jobportal.entity.*;
import com.jobportal.repo.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.nio.file.*;
import java.util.*;
@RestController @RequestMapping("/api")
public class ApplicationController {
  private final ApplicationRepository apps; private final JobRepository jobs; private final UserRepository users;
  @Value("${app.upload-dir}") private String uploadDir;
  public ApplicationController(ApplicationRepository a, JobRepository j, UserRepository u){ apps=a; jobs=j; users=u; }

  @PostMapping("/jobs/{id}/apply") @PreAuthorize("hasRole('CANDIDATE')")
  public ResponseEntity<?> apply(@PathVariable Long id, @RequestParam("resume") MultipartFile file, Authentication a) throws Exception {
    var job = jobs.findById(id).orElse(null);
    if (job == null) return ResponseEntity.notFound().build();
    var me = users.findByEmail(a.getName()).orElseThrow();
    if (apps.existsByJobIdAndCandidateId(id, me.getId())) return ResponseEntity.status(409).body(Map.of("error","You already applied to this job"));
    String name = file.getOriginalFilename();
    if (name == null || !name.toLowerCase().endsWith(".pdf")) return ResponseEntity.badRequest().body(Map.of("error","Resume must be a PDF"));
    Files.createDirectories(Paths.get(uploadDir));
    Path dest = Paths.get(uploadDir, UUID.randomUUID() + ".pdf");
    file.transferTo(dest.toAbsolutePath());
    var ap = new Application(); ap.setJob(job); ap.setCandidate(me); ap.setResumePath(dest.toString());
    return ResponseEntity.ok(apps.save(ap));
  }
  @GetMapping("/applications/my") @PreAuthorize("hasRole('CANDIDATE')")
  public List<Application> mine(Authentication a){ return apps.findByCandidateOrderByAppliedAtDesc(users.findByEmail(a.getName()).orElseThrow()); }

  @GetMapping("/jobs/{id}/applications") @PreAuthorize("hasRole('RECRUITER')")
  public ResponseEntity<?> forJob(@PathVariable Long id, Authentication a){
    var job = jobs.findById(id).orElse(null);
    if (job == null) return ResponseEntity.notFound().build();
    if (!job.getRecruiter().getEmail().equals(a.getName())) return ResponseEntity.status(403).build();
    return ResponseEntity.ok(apps.findByJobId(id));
  }
  @PatchMapping("/applications/{id}/status") @PreAuthorize("hasRole('RECRUITER')")
  public ResponseEntity<?> status(@PathVariable Long id, @RequestBody Map<String,String> body, Authentication a){
    var ap = apps.findById(id).orElse(null);
    if (ap == null) return ResponseEntity.notFound().build();
    if (!ap.getJob().getRecruiter().getEmail().equals(a.getName())) return ResponseEntity.status(403).build();
    ap.setStatus(Application.Status.valueOf(body.get("status")));
    return ResponseEntity.ok(apps.save(ap));
  }
}
