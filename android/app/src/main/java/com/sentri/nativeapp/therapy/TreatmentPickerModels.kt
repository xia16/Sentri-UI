package com.sentri.nativeapp.therapy

import com.sentri.nativeapp.R
import java.util.Locale

internal data class TreatmentMedicineCategory(val id: String, val title: Int, val examples: Int, val rowTitle: Int = title)
internal val treatmentMedicineCategories = listOf(
    TreatmentMedicineCategory("antibiotics", R.string.treatment_category_antibiotics, R.string.treatment_category_antibiotics_examples, R.string.treatment_category_antibiotics_full),
    TreatmentMedicineCategory("pain", R.string.treatment_category_pain, R.string.treatment_category_pain_examples, R.string.treatment_category_pain_full),
    TreatmentMedicineCategory("parasites", R.string.treatment_category_parasites, R.string.treatment_category_parasites_examples, R.string.treatment_category_parasites_full),
    TreatmentMedicineCategory("vaccines", R.string.treatment_category_vaccines, R.string.treatment_category_vaccines_examples, R.string.treatment_category_vaccines_full),
    TreatmentMedicineCategory("hormones", R.string.treatment_category_hormones, R.string.treatment_category_hormones_examples, R.string.treatment_category_hormones_full),
    TreatmentMedicineCategory("vitamins", R.string.treatment_category_vitamins, R.string.treatment_category_vitamins_examples, R.string.treatment_category_vitamins_full),
    TreatmentMedicineCategory("other", R.string.treatment_category_other, R.string.treatment_category_other_examples, R.string.treatment_category_other_full)
)
// Exact-name UI grouping from Sentri-UI f66affd; no dosage or withdrawal inference.
private val medicineCategoryNames = mapOf(
    "amoxicillin" to "antibiotics",
    "阿莫西林" to "antibiotics",
    "ampicillin" to "antibiotics",
    "氨苄西林" to "antibiotics",
    "penicillin" to "antibiotics",
    "青霉素" to "antibiotics",
    "ceftiofur" to "antibiotics",
    "头孢噻呋" to "antibiotics",
    "enrofloxacin" to "antibiotics",
    "恩诺沙星" to "antibiotics",
    "florfenicol" to "antibiotics",
    "氟苯尼考" to "antibiotics",
    "tulathromycin" to "antibiotics",
    "泰拉霉素" to "antibiotics",
    "tylosin" to "antibiotics",
    "泰乐菌素" to "antibiotics",
    "tilmicosin" to "antibiotics",
    "替米考星" to "antibiotics",
    "tylvalosin" to "antibiotics",
    "泰万菌素" to "antibiotics",
    "tiamulin" to "antibiotics",
    "泰妙菌素" to "antibiotics",
    "lincomycin" to "antibiotics",
    "林可霉素" to "antibiotics",
    "doxycycline" to "antibiotics",
    "多西环素" to "antibiotics",
    "oxytetracycline" to "antibiotics",
    "土霉素" to "antibiotics",
    "gentamicin" to "antibiotics",
    "庆大霉素" to "antibiotics",
    "spectinomycin" to "antibiotics",
    "大观霉素" to "antibiotics",
    "sulfonamide + trimethoprim" to "antibiotics",
    "磺胺类" to "antibiotics",
    "meloxicam" to "pain",
    "美洛昔康" to "pain",
    "flunixin" to "pain",
    "氟尼辛葡甲胺" to "pain",
    "ketoprofen" to "pain",
    "酮洛芬" to "pain",
    "metamizole" to "pain",
    "安乃近" to "pain",
    "dexamethasone" to "pain",
    "地塞米松" to "pain",
    "ivermectin" to "parasites",
    "伊维菌素" to "parasites",
    "doramectin" to "parasites",
    "多拉菌素" to "parasites",
    "abamectin" to "parasites",
    "阿维菌素" to "parasites",
    "fenbendazole" to "parasites",
    "芬苯达唑" to "parasites",
    "albendazole" to "parasites",
    "阿苯达唑" to "parasites",
    "toltrazuril" to "parasites",
    "托曲珠利" to "parasites",
    "classical swine fever" to "vaccines",
    "猪瘟" to "vaccines",
    "prrs" to "vaccines",
    "蓝耳病" to "vaccines",
    "pcv2" to "vaccines",
    "圆环病毒" to "vaccines",
    "mycoplasma" to "vaccines",
    "支原体" to "vaccines",
    "foot-and-mouth disease" to "vaccines",
    "口蹄疫" to "vaccines",
    "pseudorabies" to "vaccines",
    "伪狂犬病" to "vaccines",
    "ped" to "vaccines",
    "流行性腹泻" to "vaccines",
    "porcine parvovirus" to "vaccines",
    "细小病毒" to "vaccines",
    "erysipelas" to "vaccines",
    "丹毒" to "vaccines",
    "glässer's disease" to "vaccines",
    "副猪嗜血杆菌病" to "vaccines",
    "streptococcus" to "vaccines",
    "链球菌病" to "vaccines",
    "app" to "vaccines",
    "传染性胸膜肺炎" to "vaccines",
    "e. coli" to "vaccines",
    "大肠杆菌病" to "vaccines",
    "japanese encephalitis" to "vaccines",
    "乙型脑炎" to "vaccines",
    "swine influenza" to "vaccines",
    "猪流感" to "vaccines",
    "oxytocin" to "hormones",
    "缩宫素" to "hormones",
    "carbetocin" to "hormones",
    "卡贝缩宫素" to "hormones",
    "cloprostenol (pgf2α)" to "hormones",
    "氯前列醇" to "hormones",
    "altrenogest" to "hormones",
    "烯丙孕素" to "hormones",
    "pg600 (ecg + hcg)" to "hormones",
    "孕马血清/绒促" to "hormones",
    "gonadorelin" to "hormones",
    "戈那瑞林" to "hormones",
    "iron dextran" to "vitamins",
    "右旋糖酐铁" to "vitamins",
    "gleptoferron" to "vitamins",
    "葡庚糖酐铁" to "vitamins",
    "vitamin e + selenium" to "vitamins",
    "维生素e硒" to "vitamins",
    "vitamin ad3e" to "vitamins",
    "维生素ad3e" to "vitamins",
    "vitamin b complex" to "vitamins",
    "复合维生素b" to "vitamins",
    "vitamin c" to "vitamins",
    "维生素c" to "vitamins",
    "electrolytes and multivitamins" to "vitamins",
    "电解多维" to "vitamins",
    "glucose / saline" to "other",
    "葡萄糖/生理盐水" to "other",
    "probiotics" to "other",
    "益生菌" to "other"
)
internal fun treatmentMedicineCategory(medicine: TherapyMedication): String {
    val matches = listOf(medicine.chinese, medicine.english).mapNotNull { medicineCategoryNames[it.trim().lowercase(Locale.ROOT)] }.distinct()
    return matches.singleOrNull() ?: "other"
}
internal data class TreatmentMethodOption(val code: String, val label: Int)
// Prototype route vocabulary; these are local form values, not legacy treatment-directory IDs.
internal val treatmentMethodOptions = listOf(
    TreatmentMethodOption("Injection", R.string.treatment_draft_method_injection),
    TreatmentMethodOption("Oral", R.string.treatment_draft_method_oral),
    TreatmentMethodOption("Topical", R.string.treatment_draft_method_topical),
    TreatmentMethodOption("In feed", R.string.treatment_draft_method_feed),
    TreatmentMethodOption("In water", R.string.treatment_draft_method_water),
)

/** UI catalogue entries have no implied backend identity. No sample withdrawal or dosage is imported. */
internal data class TreatmentMedicineOption(val id: String, val chinese: String, val english: String,
    val category: String, val backendId: String? = null)
internal val treatmentStartingMedicines = listOf(
    TreatmentMedicineOption("design:amoxicillin", "阿莫西林", "Amoxicillin", "antibiotics"),
    TreatmentMedicineOption("design:ampicillin", "氨苄西林", "Ampicillin", "antibiotics"),
    TreatmentMedicineOption("design:penicillin", "青霉素", "Penicillin", "antibiotics"),
    TreatmentMedicineOption("design:ceftiofur", "头孢噻呋", "Ceftiofur", "antibiotics"),
    TreatmentMedicineOption("design:enrofloxacin", "恩诺沙星", "Enrofloxacin", "antibiotics"),
    TreatmentMedicineOption("design:florfenicol", "氟苯尼考", "Florfenicol", "antibiotics"),
    TreatmentMedicineOption("design:tulathromycin", "泰拉霉素", "Tulathromycin", "antibiotics"),
    TreatmentMedicineOption("design:tylosin", "泰乐菌素", "Tylosin", "antibiotics"),
    TreatmentMedicineOption("design:tilmicosin", "替米考星", "Tilmicosin", "antibiotics"),
    TreatmentMedicineOption("design:tylvalosin", "泰万菌素", "Tylvalosin", "antibiotics"),
    TreatmentMedicineOption("design:tiamulin", "泰妙菌素", "Tiamulin", "antibiotics"),
    TreatmentMedicineOption("design:lincomycin", "林可霉素", "Lincomycin", "antibiotics"),
    TreatmentMedicineOption("design:doxycycline", "多西环素", "Doxycycline", "antibiotics"),
    TreatmentMedicineOption("design:oxytetracycline", "土霉素", "Oxytetracycline", "antibiotics"),
    TreatmentMedicineOption("design:gentamicin", "庆大霉素", "Gentamicin", "antibiotics"),
    TreatmentMedicineOption("design:spectinomycin", "大观霉素", "Spectinomycin", "antibiotics"),
    TreatmentMedicineOption("design:sulfonamide-trimethoprim", "磺胺类", "Sulfonamide + trimethoprim", "antibiotics"),
    TreatmentMedicineOption("design:meloxicam", "美洛昔康", "Meloxicam", "pain"),
    TreatmentMedicineOption("design:flunixin", "氟尼辛葡甲胺", "Flunixin", "pain"),
    TreatmentMedicineOption("design:ketoprofen", "酮洛芬", "Ketoprofen", "pain"),
    TreatmentMedicineOption("design:metamizole", "安乃近", "Metamizole", "pain"),
    TreatmentMedicineOption("design:dexamethasone", "地塞米松", "Dexamethasone", "pain"),
    TreatmentMedicineOption("design:ivermectin", "伊维菌素", "Ivermectin", "parasites"),
    TreatmentMedicineOption("design:doramectin", "多拉菌素", "Doramectin", "parasites"),
    TreatmentMedicineOption("design:abamectin", "阿维菌素", "Abamectin", "parasites"),
    TreatmentMedicineOption("design:fenbendazole", "芬苯达唑", "Fenbendazole", "parasites"),
    TreatmentMedicineOption("design:albendazole", "阿苯达唑", "Albendazole", "parasites"),
    TreatmentMedicineOption("design:toltrazuril", "托曲珠利", "Toltrazuril", "parasites"),
    TreatmentMedicineOption("design:classical-swine-fever", "猪瘟", "Classical swine fever", "vaccines"),
    TreatmentMedicineOption("design:prrs", "蓝耳病", "PRRS", "vaccines"),
    TreatmentMedicineOption("design:pcv2", "圆环病毒", "PCV2", "vaccines"),
    TreatmentMedicineOption("design:mycoplasma", "支原体", "Mycoplasma", "vaccines"),
    TreatmentMedicineOption("design:foot-and-mouth-disease", "口蹄疫", "Foot-and-mouth disease", "vaccines"),
    TreatmentMedicineOption("design:pseudorabies", "伪狂犬病", "Pseudorabies", "vaccines"),
    TreatmentMedicineOption("design:ped", "流行性腹泻", "PED", "vaccines"),
    TreatmentMedicineOption("design:porcine-parvovirus", "细小病毒", "Porcine parvovirus", "vaccines"),
    TreatmentMedicineOption("design:erysipelas", "丹毒", "Erysipelas", "vaccines"),
    TreatmentMedicineOption("design:glasser-s-disease", "副猪嗜血杆菌病", "Glässer's disease", "vaccines"),
    TreatmentMedicineOption("design:streptococcus", "链球菌病", "Streptococcus", "vaccines"),
    TreatmentMedicineOption("design:app", "传染性胸膜肺炎", "APP", "vaccines"),
    TreatmentMedicineOption("design:e-coli", "大肠杆菌病", "E. coli", "vaccines"),
    TreatmentMedicineOption("design:japanese-encephalitis", "乙型脑炎", "Japanese encephalitis", "vaccines"),
    TreatmentMedicineOption("design:swine-influenza", "猪流感", "Swine influenza", "vaccines"),
    TreatmentMedicineOption("design:oxytocin", "缩宫素", "Oxytocin", "hormones"),
    TreatmentMedicineOption("design:carbetocin", "卡贝缩宫素", "Carbetocin", "hormones"),
    TreatmentMedicineOption("design:cloprostenol-pgf2", "氯前列醇", "Cloprostenol (PGF2α)", "hormones"),
    TreatmentMedicineOption("design:altrenogest", "烯丙孕素", "Altrenogest", "hormones"),
    TreatmentMedicineOption("design:pg600-ecg-hcg", "孕马血清/绒促", "PG600 (eCG + hCG)", "hormones"),
    TreatmentMedicineOption("design:gonadorelin", "戈那瑞林", "Gonadorelin", "hormones"),
    TreatmentMedicineOption("design:iron-dextran", "右旋糖酐铁", "Iron dextran", "vitamins"),
    TreatmentMedicineOption("design:gleptoferron", "葡庚糖酐铁", "Gleptoferron", "vitamins"),
    TreatmentMedicineOption("design:vitamin-e-selenium", "维生素E硒", "Vitamin E + selenium", "vitamins"),
    TreatmentMedicineOption("design:vitamin-ad3e", "维生素AD3E", "Vitamin AD3E", "vitamins"),
    TreatmentMedicineOption("design:vitamin-b-complex", "复合维生素B", "Vitamin B complex", "vitamins"),
    TreatmentMedicineOption("design:vitamin-c", "维生素C", "Vitamin C", "vitamins"),
    TreatmentMedicineOption("design:electrolytes-and-multivitamins", "电解多维", "Electrolytes and multivitamins", "vitamins"),
    TreatmentMedicineOption("design:glucose-saline", "葡萄糖/生理盐水", "Glucose / saline", "other"),
    TreatmentMedicineOption("design:probiotics", "益生菌", "Probiotics", "other")
)
internal fun treatmentMedicineOptions(real: List<TherapyMedication>): List<TreatmentMedicineOption> {
    val claimed = mutableSetOf<String>()
    val combined = treatmentStartingMedicines.flatMap { seed ->
        val matches = real.filter { entry -> treatmentMedicineCategory(entry) == seed.category &&
            (entry.chinese.trim().equals(seed.chinese, true) || entry.english.trim().equals(seed.english, true)) }
        if (matches.isEmpty()) listOf(seed) else matches.map { entry ->
            claimed += entry.id
            TreatmentMedicineOption(if (matches.size == 1) seed.id else entry.id, entry.chinese, entry.english, seed.category, entry.id)
        }
    }
    return combined + real.filter { it.id !in claimed }.map { entry ->
        TreatmentMedicineOption(entry.id, entry.chinese, entry.english, treatmentMedicineCategory(entry), entry.id)
    }
}

internal fun medicineCategoryIcon(id: String): String = when (id) {
    "antibiotics" -> "pill"; "pain" -> "heat"; "parasites" -> "bug"; "vaccines" -> "treat"
    "hormones" -> "repro"; "vitamins" -> "drop"; else -> "more"
}
