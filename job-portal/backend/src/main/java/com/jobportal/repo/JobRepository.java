package com.jobportal.repo;
import com.jobportal.entity.Job;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface JobRepository extends JpaRepository<Job,Long> {
  @Query("select j from Job j where (lower(j.title) like lower(concat('%',:k,'%')) or lower(j.description) like lower(concat('%',:k,'%')) or lower(coalesce(j.companyName,'')) like lower(concat('%',:k,'%'))) and lower(j.location) like lower(concat('%',:l,'%')) and (:min is null or j.salary >= :min) and (:wm is null or j.workMode = :wm) and (:jt is null or j.jobType = :jt)")
  Page<Job> search(@Param("k") String k, @Param("l") String l, @Param("min") Integer min, @Param("wm") Job.WorkMode wm, @Param("jt") Job.JobType jt, Pageable p);
  List<Job> findByRecruiterEmailOrderByCreatedAtDesc(String email);
}
