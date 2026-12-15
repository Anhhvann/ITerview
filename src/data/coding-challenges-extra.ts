import type { CodingChallenge } from "@/types";

/** 12 additional Blind-75 / Tech Interview Handbook coding challenges with runnable test cases. */
export const EXTRA_CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: "cc-valid-anagram",
    title: "Valid Anagram — Kiểm tra hai chuỗi đảo chữ",
    difficulty: "Easy",
    track: "software",
    tags: ["Hash Map", "String", "Counting"],
    description:
      "Cho hai chuỗi `s` và `t`. Trả về `true` nếu `t` là một anagram (đảo chữ, dùng đúng các ký tự với cùng số lần xuất hiện) của `s`, ngược lại trả về `false`.",
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: "true" },
      { input: 's = "rat", t = "car"', output: "false" },
    ],
    functionName: "isAnagram",
    starterCode: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  // Đếm tần suất ký tự bằng Map hoặc Object
  return false;
}`,
    solutionCode: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const count = {};
  for (const ch of s) count[ch] = (count[ch] || 0) + 1;
  for (const ch of t) {
    if (!count[ch]) return false;
    count[ch]--;
  }
  return true;
}`,
    complexityHint: "Time: O(n) | Space: O(1) (tối đa 26 ký tự chữ cái thường).",
    testCases: [
      { input: ["anagram", "nagaram"], expected: true, label: "Valid anagram" },
      { input: ["rat", "car"], expected: false, label: "Different letters" },
      { input: ["a", "ab"], expected: false, label: "Different length" },
      { input: ["listen", "silent"], expected: true, label: "Classic pair" },
    ],
  },
  {
    id: "cc-best-time-stock",
    title: "Best Time to Buy & Sell Stock — Lợi nhuận cổ phiếu tối đa",
    difficulty: "Easy",
    track: "software",
    tags: ["Sliding Window", "Greedy", "Array"],
    description:
      "Cho mảng `prices` trong đó `prices[i]` là giá cổ phiếu ngày thứ `i`. Bạn chỉ được chọn 1 ngày để mua và 1 ngày sau đó để bán. Trả về lợi nhuận lớn nhất có thể đạt được (hoặc `0` nếu không có lãi).",
    examples: [
      { input: "prices = [7, 1, 5, 3, 6, 4]", output: "5", explanation: "Mua ngày 2 (giá 1), bán ngày 5 (giá 6) → lãi 5." },
      { input: "prices = [7, 6, 4, 3, 1]", output: "0" },
    ],
    functionName: "maxProfit",
    starterCode: `function maxProfit(prices) {
  let minPrice = Infinity;
  let best = 0;
  // Duyệt 1 vòng O(n) cập nhật giá thấp nhất và lãi lớn nhất
  return best;
}`,
    solutionCode: `function maxProfit(prices) {
  let minPrice = Infinity;
  let best = 0;
  for (const p of prices) {
    if (p < minPrice) minPrice = p;
    else if (p - minPrice > best) best = p - minPrice;
  }
  return best;
}`,
    complexityHint: "Time: O(n) | Space: O(1) — duyệt 1 lần giữ minPrice.",
    testCases: [
      { input: [[7, 1, 5, 3, 6, 4]], expected: 5, label: "Standard profit" },
      { input: [[7, 6, 4, 3, 1]], expected: 0, label: "Monotonic decreasing" },
      { input: [[2, 4, 1]], expected: 2, label: "Min near end" },
      { input: [[1, 2]], expected: 1, label: "Two days" },
    ],
  },
  {
    id: "cc-contains-duplicate",
    title: "Contains Duplicate — Kiểm tra phần tử trùng lặp",
    difficulty: "Easy",
    track: "software",
    tags: ["Hash Set", "Array"],
    description:
      "Cho mảng số nguyên `nums`. Trả về `true` nếu có ít nhất một giá trị xuất hiện từ 2 lần trở lên, và `false` nếu mọi phần tử đều đôi một khác nhau.",
    examples: [
      { input: "nums = [1, 2, 3, 1]", output: "true" },
      { input: "nums = [1, 2, 3, 4]", output: "false" },
    ],
    functionName: "containsDuplicate",
    starterCode: `function containsDuplicate(nums) {
  // Dùng Set để kiểm tra O(1) mỗi phần tử
  return false;
}`,
    solutionCode: `function containsDuplicate(nums) {
  const seen = new Set();
  for (const n of nums) {
    if (seen.has(n)) return true;
    seen.add(n);
  }
  return false;
}`,
    complexityHint: "Time: O(n) | Space: O(n) với Hash Set.",
    testCases: [
      { input: [[1, 2, 3, 1]], expected: true, label: "Has duplicate" },
      { input: [[1, 2, 3, 4]], expected: false, label: "All unique" },
      { input: [[1, 1, 1, 3, 3, 4]], expected: true, label: "Multiple duplicates" },
      { input: [[]], expected: false, label: "Empty array" },
    ],
  },
  {
    id: "cc-binary-search",
    title: "Binary Search — Tìm kiếm nhị phân trên mảng tăng dần",
    difficulty: "Easy",
    track: "software",
    tags: ["Binary Search", "Array", "O(log n)"],
    description:
      "Cho mảng số nguyên `nums` đã sắp xếp tăng dần và số `target`. Hãy trả về chỉ số của `target` trong mảng với độ phức tạp `O(log n)`, hoặc `-1` nếu không tồn tại.",
    examples: [
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 9", output: "4" },
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 2", output: "-1" },
    ],
    functionName: "search",
    starterCode: `function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    // So sánh nums[mid] với target
  }
  return -1;
}`,
    solutionCode: `function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
    complexityHint: "Time: O(log n) | Space: O(1).",
    testCases: [
      { input: [[-1, 0, 3, 5, 9, 12], 9], expected: 4, label: "Found in right half" },
      { input: [[-1, 0, 3, 5, 9, 12], 2], expected: -1, label: "Not found" },
      { input: [[5], 5], expected: 0, label: "Single element hit" },
      { input: [[1, 3, 5, 7], 1], expected: 0, label: "First element" },
    ],
  },
  {
    id: "cc-max-subarray",
    title: "Maximum Subarray (Kadane) — Tổng mảng con liên tiếp lớn nhất",
    difficulty: "Medium",
    track: "software",
    tags: ["Dynamic Programming", "Kadane", "Array"],
    description:
      "Cho mảng số nguyên `nums` (có thể chứa số âm). Tìm tổng lớn nhất của một mảng con liên tiếp (chứa ít nhất 1 phần tử).",
    examples: [
      { input: "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]", output: "6", explanation: "Mảng con [4, -1, 2, 1] có tổng lớn nhất là 6." },
      { input: "nums = [1]", output: "1" },
    ],
    functionName: "maxSubArray",
    starterCode: `function maxSubArray(nums) {
  let cur = nums[0];
  let best = nums[0];
  // Thuật toán Kadane: cur = Math.max(nums[i], cur + nums[i])
  return best;
}`,
    solutionCode: `function maxSubArray(nums) {
  let cur = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    cur = Math.max(nums[i], cur + nums[i]);
    best = Math.max(best, cur);
  }
  return best;
}`,
    complexityHint: "Time: O(n) | Space: O(1) với thuật toán Kadane.",
    testCases: [
      { input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6, label: "Classic Kadane" },
      { input: [[1]], expected: 1, label: "Single element" },
      { input: [[5, 4, -1, 7, 8]], expected: 23, label: "Whole array" },
      { input: [[-3, -2, -5, -1]], expected: -1, label: "All negative" },
    ],
  },
  {
    id: "cc-longest-substring",
    title: "Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    track: "software",
    tags: ["Sliding Window", "Hash Map", "String"],
    description:
      "Cho chuỗi `s`. Tìm độ dài của chuỗi con liên tiếp dài nhất không chứa ký tự nào bị lặp lại.",
    examples: [
      { input: 's = "abcabcbb"', output: "3", explanation: 'Chuỗi con dài nhất là "abc", độ dài 3.' },
      { input: 's = "bbbbb"', output: "1" },
      { input: 's = "pwwkew"', output: "3" },
    ],
    functionName: "lengthOfLongestSubstring",
    starterCode: `function lengthOfLongestSubstring(s) {
  const lastIndex = new Map();
  let left = 0, best = 0;
  // Dịch cửa sổ trượt khi gặp ký tự trùng trong [left, right]
  return best;
}`,
    solutionCode: `function lengthOfLongestSubstring(s) {
  const last = new Map();
  let left = 0, best = 0;
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    if (last.has(ch) && last.get(ch) >= left) {
      left = last.get(ch) + 1;
    }
    last.set(ch, r);
    best = Math.max(best, r - left + 1);
  }
  return best;
}`,
    complexityHint: "Time: O(n) | Space: O(min(n, alphabet)) với Sliding Window.",
    testCases: [
      { input: ["abcabcbb"], expected: 3, label: "Repeating pattern" },
      { input: ["bbbbb"], expected: 1, label: "All identical" },
      { input: ["pwwkew"], expected: 3, label: "Middle repeat" },
      { input: [""], expected: 0, label: "Empty string" },
    ],
  },
  {
    id: "cc-product-except-self",
    title: "Product of Array Except Self — Tích mảng trừ chính nó",
    difficulty: "Medium",
    track: "software",
    tags: ["Prefix Sum", "Array", "O(n)"],
    description:
      "Cho mảng số nguyên `nums`. Trả về mảng `answer` sao cho `answer[i]` bằng tích của tất cả phần tử trong `nums` ngoại trừ `nums[i]`. Không dùng phép chia và chạy trong `O(n)`.",
    examples: [
      { input: "nums = [1, 2, 3, 4]", output: "[24, 12, 8, 6]" },
      { input: "nums = [-1, 1, 0, -3, 3]", output: "[0, 0, 9, 0, 0]" },
    ],
    functionName: "productExceptSelf",
    starterCode: `function productExceptSelf(nums) {
  const n = nums.length;
  const res = new Array(n).fill(1);
  // Bước 1: nhân dồn prefix từ trái sang phải
  // Bước 2: nhân dồn suffix từ phải sang trái
  return res;
}`,
    solutionCode: `function productExceptSelf(nums) {
  const n = nums.length;
  const res = new Array(n).fill(1);
  let prefix = 1;
  for (let i = 0; i < n; i++) {
    res[i] = prefix;
    prefix *= nums[i];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    res[i] *= suffix;
    suffix *= nums[i];
  }
  return res.map((v) => (Object.is(v, -0) ? 0 : v));
}`,
    complexityHint: "Time: O(n) | Space: O(1) ngoài mảng kết quả.",
    testCases: [
      { input: [[1, 2, 3, 4]], expected: [24, 12, 8, 6], label: "Positive ints" },
      { input: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0], label: "Contains zero" },
      { input: [[2, 3]], expected: [3, 2], label: "Two elements" },
    ],
  },
  {
    id: "cc-merge-intervals",
    title: "Merge Intervals — Gộp các khoảng thời gian chồng lấn",
    difficulty: "Medium",
    track: "software",
    tags: ["Sorting", "Intervals", "Array"],
    description:
      "Cho mảng các khoảng `intervals[i] = [start, end]`. Hãy gộp tất cả các khoảng chồng lấn hoặc chạm nhau và trả về mảng các khoảng không chồng lấn theo thứ tự tăng dần.",
    examples: [
      { input: "intervals = [[1,3],[2,6],[8,10],[15,18]]", output: "[[1,6],[8,10],[15,18]]" },
      { input: "intervals = [[1,4],[4,5]]", output: "[[1,5]]" },
    ],
    functionName: "mergeIntervals",
    starterCode: `function mergeIntervals(intervals) {
  if (!intervals.length) return [];
  // Sắp xếp theo điểm bắt đầu rồi gộp tuần tự
  return intervals;
}`,
    solutionCode: `function mergeIntervals(intervals) {
  if (!intervals.length) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged = [sorted[0].slice()];
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    if (sorted[i][0] <= last[1]) {
      last[1] = Math.max(last[1], sorted[i][1]);
    } else {
      merged.push(sorted[i].slice());
    }
  }
  return merged;
}`,
    complexityHint: "Time: O(n log n) do sắp xếp | Space: O(n).",
    testCases: [
      { input: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]], label: "Multiple overlaps" },
      { input: [[[1, 4], [4, 5]]], expected: [[1, 5]], label: "Touching boundaries" },
      { input: [[[4, 7], [1, 4]]], expected: [[1, 7]], label: "Unsorted input" },
    ],
  },
  {
    id: "cc-climbing-stairs",
    title: "Climbing Stairs — Đếm số cách leo cầu thang",
    difficulty: "Easy",
    track: "software",
    tags: ["Dynamic Programming", "Fibonacci"],
    description:
      "Cầu thang có `n` bậc. Mỗi lần bạn có thể bước 1 hoặc 2 bậc. Hỏi có bao nhiêu cách khác nhau để leo lên đúng bậc thứ `n`?",
    examples: [
      { input: "n = 2", output: "2", explanation: "1+1 hoặc 2." },
      { input: "n = 3", output: "3", explanation: "1+1+1, 1+2 hoặc 2+1." },
    ],
    functionName: "climbStairs",
    starterCode: `function climbStairs(n) {
  if (n <= 2) return n;
  // Quy hoạch động O(1) bộ nhớ
  return 0;
}`,
    solutionCode: `function climbStairs(n) {
  if (n <= 2) return n;
  let a = 1, b = 2;
  for (let i = 3; i <= n; i++) {
    const next = a + b;
    a = b;
    b = next;
  }
  return b;
}`,
    complexityHint: "Time: O(n) | Space: O(1).",
    testCases: [
      { input: [2], expected: 2, label: "n = 2" },
      { input: [3], expected: 3, label: "n = 3" },
      { input: [5], expected: 8, label: "n = 5" },
      { input: [10], expected: 89, label: "n = 10" },
    ],
  },
  {
    id: "cc-coin-change",
    title: "Coin Change — Số đồng xu ít nhất để đổi tiền",
    difficulty: "Medium",
    track: "software",
    tags: ["Dynamic Programming", "Knapsack"],
    description:
      "Cho mảng mệnh giá xu `coins` và tổng tiền `amount`. Trả về số đồng xu ít nhất cần dùng để tạo đúng `amount`, hoặc `-1` nếu không thể đổi được.",
    examples: [
      { input: "coins = [1, 2, 5], amount = 11", output: "3", explanation: "11 = 5 + 5 + 1." },
      { input: "coins = [2], amount = 3", output: "-1" },
    ],
    functionName: "coinChange",
    starterCode: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  // Tính dp[a] = min(dp[a], dp[a - c] + 1)
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    solutionCode: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (a - c >= 0) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    complexityHint: "Time: O(amount * coins.length) | Space: O(amount).",
    testCases: [
      { input: [[1, 2, 5], 11], expected: 3, label: "Standard DP" },
      { input: [[2], 3], expected: -1, label: "Impossible" },
      { input: [[1], 0], expected: 0, label: "Zero amount" },
      { input: [[1, 3, 4], 6], expected: 2, label: "Greedy fails (3+3)" },
    ],
  },
  {
    id: "cc-flatten-deep",
    title: "Deep Flatten Array — Làm phẳng mảng lồng nhau (Frontend)",
    difficulty: "Easy",
    track: "frontend",
    tags: ["JavaScript", "Recursion", "Frontend"],
    description:
      "Viết hàm `flattenDeep(arr)` làm phẳng hoàn toàn một mảng lồng nhau nhiều cấp bất kỳ thành mảng 1 chiều (không dùng `Array.prototype.flat`).",
    examples: [
      { input: "arr = [1, [2, [3, [4]], 5]]", output: "[1, 2, 3, 4, 5]" },
      { input: "arr = [[], [1], [[2]]]", output: "[1, 2]" },
    ],
    functionName: "flattenDeep",
    starterCode: `function flattenDeep(arr) {
  const result = [];
  // Duyệt đệ quy hoặc dùng Stack
  return result;
}`,
    solutionCode: `function flattenDeep(arr) {
  const result = [];
  for (const item of arr) {
    if (Array.isArray(item)) result.push(...flattenDeep(item));
    else result.push(item);
  }
  return result;
}`,
    complexityHint: "Time: O(N) với N là tổng số phần tử | Space: O(D) theo độ sâu lồng nhau.",
    testCases: [
      { input: [[1, [2, [3, [4]], 5]]], expected: [1, 2, 3, 4, 5], label: "Deep nested" },
      { input: [[[], [1], [[2]]]], expected: [1, 2], label: "Empty nested arrays" },
      { input: [[1, 2, 3]], expected: [1, 2, 3], label: "Already flat" },
    ],
  },
  {
    id: "cc-top-k-frequent",
    title: "Top K Frequent Elements — K phần tử xuất hiện nhiều nhất",
    difficulty: "Medium",
    track: "data",
    tags: ["Hash Map", "Bucket Sort", "Data"],
    description:
      "Cho mảng số nguyên `nums` và số nguyên `k`. Trả về mảng gồm `k` phần tử xuất hiện nhiều lần nhất (sắp xếp giảm dần theo tần suất).",
    examples: [
      { input: "nums = [1, 1, 1, 2, 2, 3], k = 2", output: "[1, 2]" },
      { input: "nums = [4, 4, 4, 5], k = 1", output: "[4]" },
    ],
    functionName: "topKFrequent",
    starterCode: `function topKFrequent(nums, k) {
  const freq = new Map();
  // Đếm tần suất rồi dùng Bucket Sort O(n) hoặc sắp xếp O(n log n)
  return [];
}`,
    solutionCode: `function topKFrequent(nums, k) {
  const freq = new Map();
  for (const n of nums) freq.set(n, (freq.get(n) || 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([num]) => num);
}`,
    complexityHint: "Time: O(n) với Bucket Sort hoặc O(n log n) với Sort | Space: O(n).",
    testCases: [
      { input: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2], label: "Top 2" },
      { input: [[4, 4, 4, 5], 1], expected: [4], label: "Top 1" },
      { input: [[9], 1], expected: [9], label: "Single item" },
    ],
  },
];
