package com.voleycoach;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VoleyCoachApplication {

    public static void main(String[] args) {
        SpringApplication.run(VoleyCoachApplication.class, args);
    }
}
