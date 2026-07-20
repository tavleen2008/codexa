/**
 * BuilderRegistry.ts — Java helper class source code for Interview Mode.
 *
 * When the DriverGenerator detects a parameter type that requires a builder
 * (e.g. TreeNode, ListNode), it calls getBuilderSource() to retrieve the Java
 * source for that builder class. The resulting .java files are written alongside
 * Solution.java and Runner.java so javac can compile them together.
 *
 * This module is main-process only (Node.js). Do not import from the renderer.
 */

// ---------------------------------------------------------------------------
// Builder names by type token
// ---------------------------------------------------------------------------

/** Maps a Java type string to the builder class name that constructs it. */
export const TYPE_TO_BUILDER: Record<string, string> = {
  TreeNode:  'TreeBuilder',
  ListNode:  'ListBuilder',
};

/** Returns the builder class name for a given Java type, or undefined. */
export function getBuilderClassName(javaType: string): string | undefined {
  const base = javaType.replace(/\[\]/g, '').replace(/<.*>/, '').trim();
  return TYPE_TO_BUILDER[base];
}

// ---------------------------------------------------------------------------
// TreeNode + TreeBuilder
// ---------------------------------------------------------------------------

export const TREE_NODE_SOURCE = `
public class TreeNode {
    public int val;
    public TreeNode left;
    public TreeNode right;
    public TreeNode() {}
    public TreeNode(int val) { this.val = val; }
    public TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}
`.trim();

/**
 * TreeBuilder constructs a binary tree from a LeetCode-style level-order
 * Integer array (null represents a missing node).
 *
 * Example: [1, null, 2, 3] builds:
 *        1
 *         \
 *          2
 *         /
 *        3
 */
export const TREE_BUILDER_SOURCE = `
import java.util.*;

public class TreeBuilder {
    public static TreeNode build(Integer[] vals) {
        if (vals == null || vals.length == 0 || vals[0] == null) return null;
        TreeNode root = new TreeNode(vals[0]);
        Queue<TreeNode> queue = new LinkedList<>();
        queue.offer(root);
        int i = 1;
        while (i < vals.length) {
            TreeNode node = queue.poll();
            if (i < vals.length && vals[i] != null) {
                node.left = new TreeNode(vals[i]);
                queue.offer(node.left);
            }
            i++;
            if (i < vals.length && vals[i] != null) {
                node.right = new TreeNode(vals[i]);
                queue.offer(node.right);
            }
            i++;
        }
        return root;
    }

    /** Serialize a tree to a level-order list (null for missing nodes). */
    public static String serialize(TreeNode root) {
        if (root == null) return "[]";
        List<String> result = new ArrayList<>();
        Queue<TreeNode> queue = new LinkedList<>();
        queue.offer(root);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            if (node == null) {
                result.add("null");
            } else {
                result.add(String.valueOf(node.val));
                queue.offer(node.left);
                queue.offer(node.right);
            }
        }
        // Trim trailing nulls
        int last = result.size() - 1;
        while (last >= 0 && result.get(last).equals("null")) last--;
        return "[" + String.join(",", result.subList(0, last + 1)) + "]";
    }
}
`.trim();

// ---------------------------------------------------------------------------
// ListNode + ListBuilder
// ---------------------------------------------------------------------------

export const LIST_NODE_SOURCE = `
public class ListNode {
    public int val;
    public ListNode next;
    public ListNode() {}
    public ListNode(int val) { this.val = val; }
    public ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
`.trim();

export const LIST_BUILDER_SOURCE = `
public class ListBuilder {
    public static ListNode build(int[] vals) {
        if (vals == null || vals.length == 0) return null;
        ListNode dummy = new ListNode(0);
        ListNode cur = dummy;
        for (int v : vals) {
            cur.next = new ListNode(v);
            cur = cur.next;
        }
        return dummy.next;
    }

    /** Serialize a linked list to a bracket-enclosed array string. */
    public static String serialize(ListNode head) {
        StringBuilder sb = new StringBuilder("[");
        while (head != null) {
            sb.append(head.val);
            if (head.next != null) sb.append(",");
            head = head.next;
        }
        sb.append("]");
        return sb.toString();
    }
}
`.trim();

// ---------------------------------------------------------------------------
// Registry lookup
// ---------------------------------------------------------------------------

/**
 * Returns all Java source files needed for a given set of type tokens.
 * Includes both the data class (TreeNode) and the builder (TreeBuilder).
 *
 * @param types - Set of Java type strings detected in the test case
 * @returns Map of filename → source code
 */
export function getRequiredBuilderSources(types: Set<string>): Record<string, string> {
  const sources: Record<string, string> = {};

  const normalized = new Set<string>();
  for (const t of types) {
    normalized.add(t.replace(/\[\]/g, '').replace(/<.*>/, '').trim());
  }

  if (normalized.has('TreeNode')) {
    sources['TreeNode.java']   = TREE_NODE_SOURCE;
    sources['TreeBuilder.java'] = TREE_BUILDER_SOURCE;
  }
  if (normalized.has('ListNode')) {
    sources['ListNode.java']   = LIST_NODE_SOURCE;
    sources['ListBuilder.java'] = LIST_BUILDER_SOURCE;
  }

  return sources;
}
