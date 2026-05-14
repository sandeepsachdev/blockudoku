package com.example.blockudoku;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/api/scores")
public class ScoreController {

    public record Score(String name, int score) {}

    private static final int MAX_ENTRIES = 10;
    private final CopyOnWriteArrayList<Score> scores = new CopyOnWriteArrayList<>();

    @GetMapping
    public List<Score> topScores() {
        return scores.stream()
                .sorted(Comparator.comparingInt(Score::score).reversed())
                .limit(MAX_ENTRIES)
                .toList();
    }

    @PostMapping
    public List<Score> submit(@RequestBody Score submitted) {
        String name = submitted.name() == null || submitted.name().isBlank()
                ? "Player"
                : submitted.name().trim();
        if (name.length() > 16) {
            name = name.substring(0, 16);
        }
        int value = Math.max(0, submitted.score());
        scores.add(new Score(name, value));
        if (scores.size() > 200) {
            scores.subList(0, scores.size() - 200).clear();
        }
        return topScores();
    }
}
