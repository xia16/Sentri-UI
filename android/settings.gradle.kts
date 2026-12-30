pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "Sentri"
include(":app", ":core:design", ":features:home", ":features:heatcheck", ":features:heatcheck-examples")
