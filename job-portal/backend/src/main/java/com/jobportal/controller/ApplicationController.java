package com.jobportal.controller;
import com.jobportal.entity.*;
import com.jobportal.repo.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.*;
import org.springframework.http.*;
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
    if (file.isEmpty() || name == null || !name.toLowerCase().endsWith(".pdf")) return ResponseEntity.badRequest().body(Map.of("error","Resume must be a non-empty PDF"));
    byte[] head = file.getInputStream().readNBytes(4);
    if (head.length < 4 || head[0] != '%' || head[1] != 'P' || head[2] != 'D' || head[3] != 'F') return ResponseEntity.badRequest().body(Map.of("error","Invalid PDF file"));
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
    String rawStatus = body.get("status");
    if (rawStatus != null && !rawStatus.isBlank()) {
      try { ap.setStatus(Application.Status.valueOf(rawStatus.trim().toUpperCase())); }
      catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error", "Invalid status")); }
    }
    if (body.containsKey("notes")) {
      String notes = body.get("notes");
      ap.setNotes(notes == null ? null : notes.trim());
    }
    if (body.containsKey("interviewAt")) {
      String at = body.get("interviewAt");
      ap.setInterviewAt(at == null || at.isBlank() ? null : at.trim());
    }
    if (body.containsKey("interviewLink")) {
      String link = body.get("interviewLink");
      ap.setInterviewLink(link == null || link.isBlank() ? null : link.trim());
    }
    return ResponseEntity.ok(apps.save(ap));
  }
  @GetMapping("/applications/{id}/resume") @PreAuthorize("hasAnyRole('RECRUITER','CANDIDATE')")
  public ResponseEntity<Resource> resume(@PathVariable Long id, Authentication a) throws Exception {
    var ap = apps.findById(id).orElse(null);
    if (ap == null) return ResponseEntity.notFound().build();
    boolean isOwnerRecruiter = ap.getJob().getRecruiter().getEmail().equals(a.getName());
    boolean isApplicant = ap.getCandidate().getEmail().equals(a.getName());
    if (!isOwnerRecruiter && !isApplicant) return ResponseEntity.status(403).build();
    Path file = Paths.get(ap.getResumePath()).toAbsolutePath().normalize();
    if (!Files.exists(file)) return ResponseEntity.notFound().build();
    Resource res = new UrlResource(file.toUri());
    return ResponseEntity.ok()
      .contentType(MediaType.APPLICATION_PDF)
      .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"resume-" + id + ".pdf\"")
      .body(res);
  }
  @GetMapping("/applications/analytics") @PreAuthorize("hasRole('RECRUITER')")
  public Map<String,Object> analytics(Authentication a){
    var myJobs = jobs.findByRecruiterEmailOrderByCreatedAtDesc(a.getName());
    var myApps = apps.findByJobRecruiterEmail(a.getName());
    var byStatus = new LinkedHashMap<String, Long>();
    for (var s : Application.Status.values()) byStatus.put(s.name(), 0L);
    for (var ap : myApps) byStatus.merge(ap.getStatus().name(), 1L, Long::sum);
    return Map.of("totalJobs", myJobs.size(), "totalApplications", myApps.size(), "byStatus", byStatus);
  }
  @DeleteMapping("/applications/{id}") @PreAuthorize("hasRole('CANDIDATE')")
  public ResponseEntity<?> withdraw(@PathVariable Long id, Authentication a){
    var ap = apps.findById(id).orElse(null);
    if (ap == null) return ResponseEntity.notFound().build();
    if (!ap.getCandidate().getEmail().equals(a.getName())) return ResponseEntity.status(403).build();
    if (ap.getResumePath() != null) {
      try { Files.deleteIfExists(Paths.get(ap.getResumePath()).toAbsolutePath().normalize()); } catch (Exception ignored) {}
    }
    apps.delete(ap);
    return ResponseEntity.noContent().build();
  }
}
