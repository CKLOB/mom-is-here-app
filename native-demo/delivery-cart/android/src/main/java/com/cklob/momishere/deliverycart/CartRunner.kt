package com.cklob.momishere.deliverycart

import android.os.Handler
import android.os.Looper
import android.os.SystemClock

internal object CartRunner {
  const val TARGET_PACKAGE = "com.sampleapp"

  private const val TICK_MS = 700L
  private const val STEP_TIMEOUT_MS = 12_000L
  private const val TOTAL_TIMEOUT_MS = 90_000L
  private const val EXTRA_ITEM_MS = 40_000L
  private const val MAX_SCROLLS = 10

  private val AD_TEXTS = listOf("오늘 하루 보지 않기", "다시 보지 않기", "하루 동안 보지 않기")
  private val OTHER_STORE_TEXTS = listOf("다른 가게", "같은 가게의 메뉴만")
  private val LOGIN_TEXTS = listOf("로그인하고", "로그인이 필요")
  private val CLOSED_TEXTS = listOf("영업 준비중", "영업준비중", "오늘 휴무", "영업 종료", "영업종료", "주문 불가")
  private val NO_RESULT_TEXTS = listOf("검색 결과가 없", "검색결과가 없")
  private const val SOLD_OUT = "품절"
  private const val REQUIRED = "필수"

  private val ANY = Regex(".")
  private val SEARCH_ENTRY = Regex("검색")
  private val PLUS = Regex("^\\+$|수량\\s*(추가|증가|늘리|더하기|올리)|추가하기|플러스|더하기")
  private val ADD = Regex("담기")
  private val CART_OPEN = Regex("장바구니|카트")
  private val PRICE = Regex("[0-9][0-9,]*\\s*원")
  private val DIGITS = Regex("^\\s*(?:수량\\s*)?([0-9]{1,2})\\s*개?\\s*$")

  enum class Step { LAUNCH, SEARCH_OPEN, SEARCH_INPUT, RESULTS, STORE, MENU, CART }

  data class Item(val menu: String, val quantity: Int)

  data class Job(val store: String, val items: List<Item>)

  data class Line(val menu: String, val quantity: Int, val price: String)

  data class Result(
    val status: String,
    val reason: String? = null,
    val step: String? = null,
    val lines: List<Line> = emptyList(),
  ) {
    fun toMap(): Map<String, Any> = buildMap {
      put("status", status)
      reason?.let { put("reason", it) }
      step?.let { put("step", it) }
      put("lines", lines.map { mapOf("menu" to it.menu, "quantity" to it.quantity, "price" to it.price) })
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private var job: Job? = null
  private var index = 0
  private var rewound = true
  private var step = Step.LAUNCH
  private var startedAt = 0L
  private var stepStartedAt = 0L
  private var scrolls = 0
  private var textSet = false
  private var cartOpened = false
  private var onStep: ((String) -> Unit)? = null
  private var onDone: ((Result) -> Unit)? = null
  private val tick = Runnable { advance() }

  fun isRunning() = job != null

  fun begin(next: Job, stepListener: (String) -> Unit, doneListener: (Result) -> Unit) {
    handler.post {
      if (job != null) {
        doneListener(Result("FAILED", "BUSY"))
        return@post
      }
      job = next
      index = 0
      rewound = true
      onStep = stepListener
      onDone = doneListener
      startedAt = SystemClock.uptimeMillis()
      go(Step.LAUNCH)
      DeliveryCartService.instance?.showOverlay()
      handler.postDelayed(tick, TICK_MS * 2)
    }
  }

  fun stop(reason: String) {
    handler.post { finish(Result("STOPPED", reason, step.name)) }
  }

  private fun finish(result: Result) {
    if (job == null) return
    job = null
    handler.removeCallbacks(tick)
    DeliveryCartService.instance?.hideOverlay()
    val done = onDone
    onDone = null
    onStep = null
    done?.invoke(result)
  }

  private fun fail(reason: String) = finish(Result("FAILED", reason, step.name))

  private fun go(next: Step) {
    step = next
    stepStartedAt = SystemClock.uptimeMillis()
    scrolls = 0
    textSet = false
    cartOpened = false
    onStep?.invoke(next.name)
  }

  private fun timeoutReason() = when (step) {
    Step.LAUNCH -> "APP_NOT_OPENED"
    Step.SEARCH_OPEN -> "SEARCH_NOT_FOUND"
    Step.SEARCH_INPUT -> "SEARCH_SUBMIT"
    Step.RESULTS -> "STORE_NOT_FOUND"
    Step.STORE -> "MENU_NOT_FOUND"
    Step.MENU -> "ADD_NOT_FOUND"
    Step.CART -> "CART_NOT_FOUND"
  }

  private fun advance() {
    val j = job ?: return
    val service = DeliveryCartService.instance ?: return fail("SERVICE_OFF")
    val now = SystemClock.uptimeMillis()
    if (now - startedAt > TOTAL_TIMEOUT_MS + j.items.lastIndex * EXTRA_ITEM_MS) return fail("TIMEOUT")
    val root = service.targetRoot()
    if (root != null) {
      val screen = CartScreen(root)
      when {
        screen.hasAny(OTHER_STORE_TEXTS) -> return fail("OTHER_STORE_CART")
        screen.hasAny(AD_TEXTS) -> return fail("AD_POPUP")
        screen.hasAny(LOGIN_TEXTS) -> return fail("LOGIN_REQUIRED")
      }
      when (step) {
        Step.LAUNCH -> go(Step.SEARCH_OPEN)
        Step.SEARCH_OPEN -> openSearch(screen)
        Step.SEARCH_INPUT -> typeStore(screen, j)
        Step.RESULTS -> pickStore(screen, j)
        Step.STORE -> pickMenu(screen, j.items[index])
        Step.MENU -> addMenu(screen, j)
        Step.CART -> checkCart(screen, j)
      }
    } else if (step != Step.LAUNCH && now - stepStartedAt > STEP_TIMEOUT_MS) {
      return fail("LEFT_APP")
    }
    if (job == null) return
    if (SystemClock.uptimeMillis() - stepStartedAt > STEP_TIMEOUT_MS) return fail(timeoutReason())
    handler.postDelayed(tick, TICK_MS)
  }

  private fun press(outcome: Guard.Outcome): Boolean = when (outcome) {
    Guard.Outcome.Clicked -> true
    Guard.Outcome.Blocked -> {
      fail("BLOCKED_BUTTON")
      false
    }
    else -> false
  }

  private fun openSearch(screen: CartScreen) {
    if (screen.editable() != null) return go(Step.SEARCH_INPUT)
    val entry = screen.byLabel(SEARCH_ENTRY).firstOrNull() ?: return
    press(Guard.click(entry, SEARCH_ENTRY))
  }

  private fun typeStore(screen: CartScreen, j: Job) {
    val field = screen.editable() ?: return
    val current = field.text?.toString().orEmpty()
    if (normalize(current) != normalize(j.store)) {
      if (!Guard.setText(field, j.store)) fail("SEARCH_SUBMIT")
      return
    }
    if (textSet) return
    textSet = true
    if (!Guard.submit(field)) return fail("SEARCH_SUBMIT")
    go(Step.RESULTS)
  }

  private fun pickStore(screen: CartScreen, j: Job) {
    if (screen.hasAny(NO_RESULT_TEXTS)) return fail("STORE_NOT_FOUND")
    when (val m = screen.matchName(j.store)) {
      is CartScreen.Match.Found -> {
        val row = clickableOf(m.node) ?: return
        if (subtreeLabels(row).any { l -> CLOSED_TEXTS.any { l.contains(it) } }) return fail("STORE_CLOSED")
        if (press(Guard.click(m.node, ANY))) go(Step.STORE)
      }
      CartScreen.Match.Ambiguous -> fail("STORE_AMBIGUOUS")
      CartScreen.Match.None -> scrollOr(screen, "STORE_NOT_FOUND")
    }
  }

  private fun pickMenu(screen: CartScreen, item: Item) {
    if (screen.hasAny(CLOSED_TEXTS)) return fail("STORE_CLOSED")
    if (!rewound) return rewind(screen)
    when (val m = screen.matchName(item.menu)) {
      is CartScreen.Match.Found -> {
        val row = clickableOf(m.node) ?: return
        if (subtreeLabels(row).any { it.contains(SOLD_OUT) }) return fail("SOLD_OUT")
        if (press(Guard.click(m.node, ANY))) go(Step.MENU)
      }
      CartScreen.Match.Ambiguous -> fail("MENU_AMBIGUOUS")
      CartScreen.Match.None -> scrollOr(screen, "MENU_NOT_FOUND")
    }
  }

  private fun rewind(screen: CartScreen) {
    if (screen.byLabel(ADD).isNotEmpty() && screen.byLabel(PLUS).isNotEmpty()) return
    val list = screen.biggestScrollable() ?: return
    if (scrolls < MAX_SCROLLS && Guard.scrollBack(list)) {
      scrolls++
      stepStartedAt = SystemClock.uptimeMillis()
      return
    }
    scrolls = 0
    rewound = true
  }

  private fun scrollOr(screen: CartScreen, reason: String) {
    if (scrolls >= MAX_SCROLLS) return fail(reason)
    val list = screen.biggestScrollable() ?: return
    if (Guard.scroll(list)) {
      scrolls++
      stepStartedAt = SystemClock.uptimeMillis()
    } else {
      fail(reason)
    }
  }

  private fun readQuantity(plus: android.view.accessibility.AccessibilityNodeInfo): Int? {
    val box = ancestor(plus, 2)
    return subtreeLabels(box, 20).firstNotNullOfOrNull { DIGITS.find(it)?.groupValues?.get(1)?.toIntOrNull() }
  }

  private fun addMenu(screen: CartScreen, j: Job) {
    val item = j.items[index]
    val add = screen.byLabel(ADD).lastOrNull() ?: return
    if (screen.hasAny(listOf(SOLD_OUT))) return fail("SOLD_OUT")
    if (screen.hasAny(listOf(REQUIRED))) return fail("OPTIONS_REQUIRED")
    val plus = screen.byLabel(PLUS).firstOrNull()
    val count = plus?.let { readQuantity(it) } ?: 1
    if (plus == null && item.quantity > 1) return fail("QUANTITY")
    if (count > item.quantity) return fail("QUANTITY")
    if (count < item.quantity) {
      plus?.let { press(Guard.click(it, PLUS)) }
      return
    }
    if (!press(Guard.click(add, ADD))) return
    if (index == j.items.lastIndex) return go(Step.CART)
    index++
    rewound = false
    go(Step.STORE)
  }

  private fun checkCart(screen: CartScreen, j: Job) {
    if (!cartOpened) {
      val entry = screen.byLabel(CART_OPEN).lastOrNull() ?: return
      if (press(Guard.click(entry, CART_OPEN))) cartOpened = true
      return
    }
    if (!screen.hasAny(listOf("장바구니"))) return
    val lines = j.items.map { readLine(screen, it) ?: return }
    if (lines.zip(j.items).any { (line, item) -> line.quantity != item.quantity }) return fail("CART_MISMATCH")
    finish(Result("ADDED", step = step.name, lines = lines))
  }

  private fun readLine(screen: CartScreen, item: Item): Line? {
    val m = screen.matchName(item.menu) as? CartScreen.Match.Found ?: return null
    val labels = subtreeLabels(ancestor(m.node, 3), 80)
    val qty = labels.firstNotNullOfOrNull { DIGITS.find(it)?.groupValues?.get(1)?.toIntOrNull() }
    val price = labels.firstNotNullOfOrNull { PRICE.find(it)?.value?.replace(Regex("\\s+"), "") }
    if (qty == null || price == null) return null
    return Line(labelOf(m.node), qty, price)
  }
}
