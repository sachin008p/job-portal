package com.jobportal.repo;
import com.jobportal.entity.Job;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface JobRepository extends JpaRepository<Job,Long> {
  @Query("select j from Job j where lower(j.title) like lower(concat('%',:k,'%')) and lower(j.location) like lower(concat('%',:l,'%'))")
  Page<Job> search(@Param("k") String k, @Param("l") String l, Pageable p);
  List<Job> findByRecruiterEmailOrderByCreatedAtDesc(String email);
}
