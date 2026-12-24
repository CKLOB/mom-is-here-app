package com.cklob.momishere.deliverycart

import android.graphics.Rect
import android.os.Build
import android.view.accessibility.AccessibilityNodeInfo

internal fun normalize(s: String) = s.replace(Regex("\\s+"), "").lowercase()

internal fun labelOf(node: AccessibilityNodeInfo): String =
  listOfNotNull(node.text?.toString(), node.contentDescription?.toString())
    .filter { it.isNotBlank() }
    .joinToString(" ")

internal class CartScreen(root: AccessibilityNodeInfo) {
  val nodes: List<AccessibilityNodeInfo> = collect(root)

  private fun collect(root: AccessibilityNodeInfo): List<AccessibilityNodeInfo> {
    val out = ArrayList<AccessibilityNodeInfo>()
    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    while (queue.isNotEmpty() && out.size < MAX_NODES) {
      val n = queue.removeFirst()
      out.add(n)
      for (i in 0 until n.childCount) n.getChild(i)?.let { queue.add(it) }
    }
    return out
  }

  private val visible get() = nodes.filter { it.isVisibleToUser }

  fun hasAny(words: List<String>) = visible.any { n ->
    val l = labelOf(n)
    l.isNotEmpty() && words.any { l.contains(it) }
  }

  fun editable(): AccessibilityNodeInfo? = visible.firstOrNull { it.isEditable }

  fun byLabel(pattern: Regex): List<AccessibilityNodeInfo> =
    visible.filter { !it.isEditable && pattern.containsMatchIn(labelOf(it)) }

  fun matchName(target: String): Match {
    val want = normalize(target)
    val candidates = visible.filter { !it.isEditable && labelOf(it).isNotEmpty() }
    val exact = candidates.filter { normalize(labelOf(it)) == want }
    if (exact.isNotEmpty()) return Match.Found(exact.first())
    val partial = candidates.filter { normalize(labelOf(it)).contains(want) }
    val distinct = partial.map { normalize(labelOf(it)) }.distinct()
    return when {
      distinct.isEmpty() -> Match.None
      distinct.size == 1 -> Match.Found(partial.first())
      else -> Match.Ambiguous
    }
  }

  fun biggestScrollable(): AccessibilityNodeInfo? = visible
    .filter { it.isScrollable }
    .maxByOrNull { n -> Rect().also { n.getBoundsInScreen(it) }.let { it.width() * it.height() } }

  sealed class Match {
    data class Found(val node: AccessibilityNodeInfo) : Match()
    object None : Match()
    object Ambiguous : Match()
  }

  companion object {
    private const val MAX_NODES = 2500
  }
}

internal fun clickableOf(node: AccessibilityNodeInfo): AccessibilityNodeInfo? {
  var cur: AccessibilityNodeInfo? = node
  var depth = 0
  while (cur != null && depth <= 6) {
    if (cur.isClickable && cur.isEnabled) return cur
    cur = cur.parent
    depth++
  }
  return null
}

internal fun subtreeLabels(node: AccessibilityNodeInfo, limit: Int = 60): List<String> {
  val out = ArrayList<String>()
  val queue = ArrayDeque<AccessibilityNodeInfo>()
  queue.add(node)
  while (queue.isNotEmpty() && out.size < limit) {
    val n = queue.removeFirst()
    labelOf(n).takeIf { it.isNotEmpty() }?.let { out.add(it) }
    for (i in 0 until n.childCount) n.getChild(i)?.let { queue.add(it) }
  }
  return out
}

internal fun ancestor(node: AccessibilityNodeInfo, levels: Int): AccessibilityNodeInfo {
  var cur = node
  repeat(levels) { cur = cur.parent ?: return cur }
  return cur
}

internal object Guard {
  private val BLOCK = Regex(
    "(주문|결제|구매|예약|선물)\\s*하기|바로\\s*(주문|구매|결제)|비우|삭제|함께\\s*주문|결제\\s*수단"
  )

  sealed class Outcome {
    object Clicked : Outcome()
    object NotClickable : Outcome()
    object NotAllowed : Outcome()
    object Blocked : Outcome()
  }

  fun click(node: AccessibilityNodeInfo, allow: Regex): Outcome {
    val target = clickableOf(node) ?: return Outcome.NotClickable
    val label = (listOf(labelOf(target)) + subtreeLabels(target, 12)).joinToString(" ")
    if (BLOCK.containsMatchIn(label)) return Outcome.Blocked
    if (!allow.containsMatchIn(label)) return Outcome.NotAllowed
    return if (target.performAction(AccessibilityNodeInfo.ACTION_CLICK)) Outcome.Clicked else Outcome.NotClickable
  }

  fun setText(node: AccessibilityNodeInfo, text: String): Boolean {
    if (!node.isEditable) return false
    val args = android.os.Bundle().apply {
      putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
    }
    return node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
  }

  fun submit(node: AccessibilityNodeInfo): Boolean {
    if (!node.isEditable || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return false
    return node.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.id)
  }

  fun scrollBack(node: AccessibilityNodeInfo): Boolean =
    node.isScrollable && node.performAction(AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)

  fun scroll(node: AccessibilityNodeInfo): Boolean =
    node.isScrollable && node.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD)
}
