package com.cklob.momishere.deliverycart

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import android.widget.FrameLayout
import android.widget.TextView

class DeliveryCartService : AccessibilityService() {
  private var overlay: View? = null

  override fun onServiceConnected() {
    super.onServiceConnected()
    instance = this
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) = Unit

  override fun onInterrupt() {
    CartRunner.stop("INTERRUPTED")
  }

  override fun onUnbind(intent: Intent?): Boolean {
    CartRunner.stop("SERVICE_OFF")
    hideOverlay()
    instance = null
    return super.onUnbind(intent)
  }

  override fun onDestroy() {
    hideOverlay()
    if (instance === this) instance = null
    super.onDestroy()
  }

  internal fun targetRoot(): AccessibilityNodeInfo? {
    rootInActiveWindow?.takeIf { it.packageName == CartRunner.TARGET_PACKAGE }?.let { return it }
    return windows
      .filter { it.type == AccessibilityWindowInfo.TYPE_APPLICATION }
      .firstNotNullOfOrNull { w -> w.root?.takeIf { it.packageName == CartRunner.TARGET_PACKAGE } }
  }

  internal fun showOverlay() {
    if (overlay != null) return
    val wm = getSystemService(WINDOW_SERVICE) as WindowManager
    val density = resources.displayMetrics.density
    val pad = (20 * density).toInt()
    val banner = TextView(this).apply {
      text = getString(R.string.delivery_cart_overlay)
      setTextColor(Color.WHITE)
      setBackgroundColor(Color.argb(235, 28, 28, 30))
      textSize = 16f
      gravity = Gravity.CENTER
      setPadding(pad, pad, pad, pad * 2)
    }
    val layer = FrameLayout(this).apply {
      setBackgroundColor(Color.argb(24, 0, 0, 0))
      addView(
        banner,
        FrameLayout.LayoutParams(
          FrameLayout.LayoutParams.MATCH_PARENT,
          FrameLayout.LayoutParams.WRAP_CONTENT,
          Gravity.BOTTOM,
        ),
      )
      setOnTouchListener { v, e ->
        if (e.action == MotionEvent.ACTION_DOWN) {
          v.performClick()
          CartRunner.stop("USER_TOUCH")
        }
        true
      }
    }
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    )
    runCatching {
      wm.addView(layer, params)
      overlay = layer
    }
  }

  internal fun hideOverlay() {
    val view = overlay ?: return
    overlay = null
    runCatching { (getSystemService(WINDOW_SERVICE) as WindowManager).removeView(view) }
  }

  companion object {
    @Volatile
    internal var instance: DeliveryCartService? = null
      private set
  }
}
