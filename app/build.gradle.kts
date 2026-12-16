import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// La firma di rilascio: firma.properties nella radice del progetto (storeFile, storePassword,
// keyAlias, keyPassword) e la chiave che nomina, tutte e due fuori da git.
// Senza quel file la build di prova (assembleDebug) va lo stesso; quella di rilascio non firma.
val firma = Properties().apply {
    val file = rootProject.file("firma.properties")
    if (file.isFile) file.inputStream().use { load(it) }
}

android {
    namespace = "com.daveide.bigmoney"
    compileSdk = 34

    defaultConfig {
        // L'HTML dell'app sta in app/src/main/assets/index.html: è lo stesso file che si apre nel browser.
        applicationId = "io.github.daveide90.bigmoney"
        minSdk = 26
        targetSdk = 34
        versionCode = 10
        versionName = "1.5.0"
        resValue("string", "app_name", "Big Money")
    }

    signingConfigs {
        create("release") {
            if (!firma.isEmpty) {
                storeFile = file(firma.getProperty("storeFile"))
                storePassword = firma.getProperty("storePassword")
                keyAlias = firma.getProperty("keyAlias")
                keyPassword = firma.getProperty("keyPassword")
            }
            enableV2Signing = true
            enableV3Signing = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (!firma.isEmpty) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
}
