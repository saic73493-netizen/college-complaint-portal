package com.college.complaint;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CampusComplaintApplication {

    public static void main(String[] args) {
        SpringApplication.run(CampusComplaintApplication.class, args);
        System.out.println("\n=======================================================");
        System.out.println(" Campus Complaint Management System Server Running! ");
        System.out.println(" URL: http://localhost:8080 ");
        System.out.println("=======================================================\n");
    }
}
