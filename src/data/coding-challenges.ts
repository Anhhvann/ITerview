import { CodingChallenge } from "@/types";

export const CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: "cc-two-sum",
    title: "Two Sum — Tìm cặp chỉ số có tổng bằng Target",
    difficulty: "Easy",
    track: "software",
    tags: ["Hash Map", "Array", "O(n)"],
    description:
      "Cho một mảng số nguyên `nums` và một số nguyên `target`. Hãy trả về mảng gồm 2 chỉ số `[i, j]` (`i < j`) sao cho `nums[i] + nums[j] === target`. Giả sử luôn tồn tại duy nhất một đáp án hợp lệ.",
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation: "Vì nums[0] + nums[1] = 2 + 7 = 9.",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]",
      },
    ],
    functionName: "twoSum",
    starterCode: `function twoSum(nums, target) {
  // Gợi ý: Sử dụng Map để đạt độ phức tạp O(n)
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) {
      return [seen.get(complement), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
    solutionCode: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (map.has(diff)) return [map.get(diff), i];
    map.set(nums[i], i);
  }
  return [];
}`,
    complexityHint: "Time: O(n) | Space: O(n) với Hash Map (tốt hơn O(n²) vòng lặp lồng nhau).",
    testCases: [
      { input: [[2, 7, 11, 15], 9], expected: [0, 1], label: "Basic case" },
      { input: [[3, 2, 4], 6], expected: [1, 2], label: "Unsorted array" },
      { input: [[3, 3], 6], expected: [0, 1], label: "Duplicate values" },
      { input: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], label: "Negative numbers" },
    ],
  },
  {
    id: "cc-valid-parentheses",
    title: "Valid Parentheses — Kiểm tra chuỗi ngoặc hợp lệ",
    difficulty: "Easy",
    track: "software",
    tags: ["Stack", "String"],
    description:
      "Cho một chuỗi `s` chỉ chứa các ký tự `'('`, `')'`, `'{'`, `'}'`, `'['`, `']'`. Hãy viết hàm trả về `true` nếu chuỗi ngoặc đóng mở đúng thứ tự, ngược lại trả về `false`.",
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
      { input: 's = "{[]}"', output: "true" },
    ],
    functionName: "isValid",
    starterCode: `function isValid(s) {
  // Viết lời giải sử dụng Stack (mảng push/pop)
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}`,
    solutionCode: `function isValid(s) {
  const stack = [];
  const map = { ")": "(", "]": "[", "}": "{" };
  for (const c of s) {
    if (map[c]) {
      if (stack.pop() !== map[c]) return false;
    } else {
      stack.push(c);
    }
  }
  return stack.length === 0;
}`,
    complexityHint: "Time: O(n) | Space: O(n) sử dụng Stack LIFO.",
    testCases: [
      { input: ["()[]{}"], expected: true, label: "Sequential brackets" },
      { input: ["{[]}"], expected: true, label: "Nested brackets" },
      { input: ["(]"], expected: false, label: "Mismatched pair" },
      { input: ["((("], expected: false, label: "Unclosed brackets" },
    ],
  },
  {
    id: "cc-rate-limiter",
    title: "Rate Limiter — Đếm Request hợp lệ theo Sliding Window",
    difficulty: "Medium",
    track: "cyber",
    tags: ["Sliding Window", "Security", "Backend"],
    description:
      "Cho mảng `timestamps` (đã sắp xếp tăng dần, đơn vị giây) của các request từ cùng một IP, cùng `limit` (số request tối đa) và `windowSec` (khoảng cửa sổ thời gian). Hãy trả về tổng số request ĐƯỢC CHẤP NHẬN nếu áp dụng luật Sliding Window: một request tại thời điểm `t` bị từ chối nếu đã có đủ `limit` request được chấp nhận trong đoạn `(t - windowSec, t]`.",
    examples: [
      {
        input: "timestamps = [1, 2, 3, 4, 11], limit = 2, windowSec = 10",
        output: "3",
        explanation: "Chấp nhận t=1, t=2. Từ chối t=3, t=4 (đã đủ 2 trong cửa sổ 10s). Chấp nhận t=11 vì t=1 đã hết hạn.",
      },
    ],
    functionName: "countAllowedRequests",
    starterCode: `function countAllowedRequests(timestamps, limit, windowSec) {
  const accepted = [];
  for (const t of timestamps) {
    // Loại bỏ các timestamp đã nằm ngoài cửa sổ (t - windowSec, t]
    while (accepted.length > 0 && accepted[0] <= t - windowSec) {
      accepted.shift();
    }
    if (accepted.length < limit) {
      accepted.push(t);
    }
  }
  // Lưu ý: cần đếm tổng số request đã chấp nhận (không chỉ độ dài cuối của queue)
  return 0;
}`,
    solutionCode: `function countAllowedRequests(timestamps, limit, windowSec) {
  const queue = [];
  let totalAccepted = 0;
  for (const t of timestamps) {
    while (queue.length > 0 && queue[0] <= t - windowSec) {
      queue.shift();
    }
    if (queue.length < limit) {
      queue.push(t);
      totalAccepted++;
    }
  }
  return totalAccepted;
}`,
    complexityHint: "Time: O(n) amortized | Space: O(limit) — rất hay hỏi trong vòng Backend & Security.",
    testCases: [
      { input: [[1, 2, 3, 4, 11], 2, 10], expected: 3, label: "Burst then recover" },
      { input: [[1, 1, 1, 1], 2, 5], expected: 2, label: "Same-second flood" },
      { input: [[1, 5, 10, 15], 1, 4], expected: 4, label: "Spaced requests" },
    ],
  },
  {
    id: "cc-top-k-events",
    title: "Top K Frequent Skills — Thống kê kỹ năng hot nhất",
    difficulty: "Medium",
    track: "data",
    tags: ["Hash Map", "Sorting", "Analytics"],
    description:
      "Cho mảng chuỗi `skills` đại diện cho các kỹ năng xuất hiện trong hàng nghìn JD và số nguyên `k`. Hãy trả về mảng gồm `k` kỹ năng xuất hiện nhiều nhất, sắp xếp theo tần suất giảm dần (nếu bằng tần suất thì sắp xếp theo thứ tự bảng chữ cái tăng dần).",
    examples: [
      {
        input: 'skills = ["sql", "python", "sql", "spark", "python", "sql"], k = 2',
        output: '["sql", "python"]',
      },
    ],
    functionName: "topKSkills",
    starterCode: `function topKSkills(skills, k) {
  const freq = new Map();
  for (const s of skills) {
    freq.set(s, (freq.get(s) || 0) + 1);
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, k)
    .map(([skill]) => skill);
}`,
    solutionCode: `function topKSkills(skills, k) {
  const freq = new Map();
  for (const s of skills) freq.set(s, (freq.get(s) || 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, k)
    .map(([skill]) => skill);
}`,
    complexityHint: "Time: O(n log n) | Space: O(n). Với dữ liệu cực lớn có thể dùng Min-Heap O(n log k).",
    testCases: [
      { input: [["sql", "python", "sql", "spark", "python", "sql"], 2], expected: ["sql", "python"], label: "Frequency order" },
      { input: [["go", "aws", "go", "aws", "rust"], 2], expected: ["aws", "go"], label: "Tie-break alphabetical" },
    ],
  },
];
