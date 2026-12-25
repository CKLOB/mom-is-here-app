package com.cklob.momishere.deliverycart

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class CartItemRecord : Record {
  @Field
  var menu: String = ""

  @Field
  var quantity: Int = 1
}

class DeliveryCartModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  private fun serviceEnabled(): Boolean {
    val mine = ComponentName(context, DeliveryCartService::class.java)
    val enabled = Settings.Secure.getString(
      context.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
    ) ?: return false
    return enabled.split(':').any { ComponentName.unflattenFromString(it) == mine }
  }

  private fun launchIntent(): Intent? =
    context.packageManager.getLaunchIntentForPackage(CartRunner.TARGET_PACKAGE)

  override fun definition() = ModuleDefinition {
    Name("DeliveryCart")

    Events("onStep")

    Function("targetPackage") { CartRunner.TARGET_PACKAGE }

    Function("isServiceEnabled") { serviceEnabled() }

    Function("isTargetInstalled") { launchIntent() != null }

    Function("isRunning") { CartRunner.isRunning() }

    Function("openServiceSettings") {
      context.startActivity(
        Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }

    Function("stop") { CartRunner.stop("STOPPED_BY_APP") }

    AsyncFunction("start") { store: String, items: List<CartItemRecord>, promise: Promise ->
      if (!serviceEnabled() || DeliveryCartService.instance == null) {
        promise.resolve(CartRunner.Result("FAILED", "SERVICE_OFF").toMap())
        return@AsyncFunction
      }
      val launch = launchIntent()
      if (launch == null) {
        promise.resolve(CartRunner.Result("FAILED", "NOT_INSTALLED").toMap())
        return@AsyncFunction
      }
      if (CartRunner.isRunning()) {
        promise.resolve(CartRunner.Result("FAILED", "BUSY").toMap())
        return@AsyncFunction
      }
      if (store.isBlank() || items.isEmpty() || items.any { it.menu.isBlank() || it.quantity !in 1..10 }) {
        promise.resolve(CartRunner.Result("FAILED", "BAD_COMMAND").toMap())
        return@AsyncFunction
      }
      CartRunner.begin(
        CartRunner.Job(store.trim(), items.map { CartRunner.Item(it.menu.trim(), it.quantity) }),
        { step -> sendEvent("onStep", mapOf("step" to step)) },
        { result -> promise.resolve(result.toMap()) },
      )
      context.startActivity(
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK),
      )
    }
  }
}
