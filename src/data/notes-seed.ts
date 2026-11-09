export interface Note {
  id: string;
  title: string;
  category: string;
  summary: string;
  code: string;
  language: string;
  tags: string[];
  createdAt: number;
}

export const NOTE_CATEGORIES = ["Algorithms", "Patterns", "Graphs", "Java", "Spring Boot", "System Design", "SQL", "Other"];

export const SEED_NOTES: Note[] = [
  {
    id: "seed-kmp",
    title: "KMP Algorithm",
    category: "Algorithms",
    summary:
      "Pattern search in O(n + m). Build the LPS (longest proper prefix that is also suffix) array, then never move the text pointer backwards.",
    language: "java",
    tags: ["strings", "lps", "O(n+m)"],
    createdAt: 1,
    code: `int[] buildLps(String p) {
    int[] lps = new int[p.length()];
    for (int i = 1, len = 0; i < p.length(); ) {
        if (p.charAt(i) == p.charAt(len)) lps[i++] = ++len;
        else if (len > 0) len = lps[len - 1];
        else lps[i++] = 0;
    }
    return lps;
}

int kmpSearch(String text, String p) {
    int[] lps = buildLps(p);
    for (int i = 0, j = 0; i < text.length(); ) {
        if (text.charAt(i) == p.charAt(j)) { i++; j++; if (j == p.length()) return i - j; }
        else if (j > 0) j = lps[j - 1];
        else i++;
    }
    return -1;
}`,
  },
  {
    id: "seed-dijkstra",
    title: "Dijkstra's Shortest Path",
    category: "Graphs",
    summary:
      "Single-source shortest path for non-negative weights. Min-heap on distance; skip stale entries. O((V + E) log V).",
    language: "java",
    tags: ["graphs", "priority-queue", "shortest-path"],
    createdAt: 2,
    code: `int[] dijkstra(List<List<int[]>> adj, int src) {
    int[] dist = new int[adj.size()];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[1] - b[1]);
    pq.offer(new int[]{src, 0});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int u = cur[0], d = cur[1];
        if (d > dist[u]) continue; // stale entry
        for (int[] e : adj.get(u)) {
            if (d + e[1] < dist[e[0]]) {
                dist[e[0]] = d + e[1];
                pq.offer(new int[]{e[0], dist[e[0]]});
            }
        }
    }
    return dist;
}`,
  },
  {
    id: "seed-sliding",
    title: "Sliding Window Template",
    category: "Patterns",
    summary:
      "Variable-size window: expand right, shrink left while the window is invalid, record the answer when valid. Works for longest/shortest subarray problems.",
    language: "java",
    tags: ["two-pointer", "subarray", "template"],
    createdAt: 3,
    code: `int longestValidWindow(int[] nums, int k) {
    int left = 0, best = 0;
    Map<Integer, Integer> freq = new HashMap<>();
    for (int right = 0; right < nums.length; right++) {
        freq.merge(nums[right], 1, Integer::sum);
        while (freq.size() > k) {            // window invalid -> shrink
            if (freq.merge(nums[left], -1, Integer::sum) == 0) freq.remove(nums[left]);
            left++;
        }
        best = Math.max(best, right - left + 1);
    }
    return best;
}`,
  },
  {
    id: "seed-spring",
    title: "Spring Boot Layered Architecture",
    category: "Spring Boot",
    summary:
      "Controller -> Service -> Repository. Controllers handle HTTP + validation, services hold business logic and @Transactional boundaries, repositories talk to the DB via JPA.",
    language: "java",
    tags: ["rest", "jpa", "backend"],
    createdAt: 4,
    code: `@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {
    private final BookingService service;

    @PostMapping
    public ResponseEntity<BookingDto> create(@Valid @RequestBody BookingRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }
}

@Service
@RequiredArgsConstructor
public class BookingService {
    private final BookingRepository repo;

    @Transactional
    public BookingDto create(BookingRequest req) {
        Booking saved = repo.save(Booking.from(req));
        return BookingDto.of(saved);
    }
}

public interface BookingRepository extends JpaRepository<Booking, Long> {}`,
  },
  {
    id: "seed-binsearch",
    title: "Binary Search on Answer",
    category: "Patterns",
    summary:
      "When the answer is monotonic (if x works, x+1 works), binary search the answer space with a feasibility check. Used in Koko Bananas, ship packages, aggressive cows.",
    language: "java",
    tags: ["binary-search", "monotonic"],
    createdAt: 5,
    code: `int minFeasible(int lo, int hi) {
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (canDo(mid)) hi = mid;   // mid works, try smaller
        else lo = mid + 1;
    }
    return lo;
}`,
  },
  {
    id: "seed-dsu",
    title: "Disjoint Set Union (Union-Find)",
    category: "Graphs",
    summary:
      "Path compression + union by size gives near O(1) per operation. Use for connected components, Kruskal's MST, cycle detection.",
    language: "java",
    tags: ["dsu", "mst", "components"],
    createdAt: 6,
    code: `class DSU {
    int[] parent, size;
    DSU(int n) {
        parent = new int[n]; size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) { return parent[x] == x ? x : (parent[x] = find(parent[x])); }
    boolean union(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (size[a] < size[b]) { int t = a; a = b; b = t; }
        parent[b] = a; size[a] += size[b];
        return true;
    }
}`,
  },
];
