package com.jobportal;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
  "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1",
  "app.upload-dir=target/test-uploads",
  "app.jwt-secret=test-secret-key-at-least-32-bytes-long-12345"
})
@AutoConfigureMockMvc
class JobPortalApplicationTests {

  @Autowired MockMvc mvc;
  @Autowired ObjectMapper mapper;

  private String registerAndGetToken(String name, String email, String role) throws Exception {
    String body = mapper.writeValueAsString(java.util.Map.of(
      "name", name, "email", email, "password", "secret123", "role", role));
    String res = mvc.perform(post("/api/auth/register")
        .contentType(MediaType.APPLICATION_JSON).content(body))
      .andExpect(status().isOk())
      .andReturn().getResponse().getContentAsString();
    return mapper.readTree(res).get("token").asText();
  }

  @Test
  void fullHiringFlowAndSecurityChecks() throws Exception {
    mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());

    String recToken = registerAndGetToken("Alice Recruiter", "alice@test.com", "RECRUITER");
    String candToken = registerAndGetToken("Bob Candidate", "bob@test.com", "CANDIDATE");

    String jobBody = mapper.writeValueAsString(java.util.Map.of(
      "title", "Backend Engineer",
      "companyName", "Acme Corp",
      "description", "Build Spring Boot APIs",
      "location", "Bengaluru",
      "salary", 1800000,
      "workMode", "REMOTE",
      "jobType", "FULL_TIME"));

    String jobRes = mvc.perform(post("/api/jobs")
        .header("Authorization", "Bearer " + recToken)
        .contentType(MediaType.APPLICATION_JSON).content(jobBody))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.companyName").value("Acme Corp"))
      .andExpect(jsonPath("$.workMode").value("REMOTE"))
      .andReturn().getResponse().getContentAsString();
    long jobId = mapper.readTree(jobRes).get("id").asLong();

    mvc.perform(get("/api/jobs").param("workMode", "REMOTE").param("keyword", "Acme"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.content", hasSize(1)))
      .andExpect(jsonPath("$.content[0].recruiter.email").doesNotExist());

    MockMultipartFile fakePdf = new MockMultipartFile("resume", "bad.pdf", "application/pdf", "not-a-pdf".getBytes());
    mvc.perform(multipart("/api/jobs/" + jobId + "/apply").file(fakePdf)
        .header("Authorization", "Bearer " + candToken))
      .andExpect(status().isBadRequest());

    MockMultipartFile realPdf = new MockMultipartFile("resume", "cv.pdf", "application/pdf", "%PDF-1.4\n%test".getBytes());
    String appRes = mvc.perform(multipart("/api/jobs/" + jobId + "/apply").file(realPdf)
        .header("Authorization", "Bearer " + candToken))
      .andExpect(status().isOk())
      .andReturn().getResponse().getContentAsString();
    JsonNode appJson = mapper.readTree(appRes);
    long appId = appJson.get("id").asLong();

    mvc.perform(patch("/api/applications/" + appId + "/status")
        .header("Authorization", "Bearer " + recToken)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"status\":\"INTERVIEWING\",\"notes\":\"Strong Java skills\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.status").value("INTERVIEWING"))
      .andExpect(jsonPath("$.notes").value("Strong Java skills"));

    mvc.perform(delete("/api/jobs/" + jobId)
        .header("Authorization", "Bearer " + recToken))
      .andExpect(status().isNoContent());
  }
}
