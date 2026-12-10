package com.jobportal.repo;
import com.jobportal.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ApplicationRepository extends JpaRepository<Application,Long> {
  List<Application> findByCandidateOrderByAppliedAtDesc(User u);
  List<Application> findByJobId(Long jobId);
  List<Application> findByJobRecruiterEmail(String email);
  boolean existsByJobIdAndCandidateId(Long jobId, Long candidateId);
  void deleteByJobId(Long jobId);
}
