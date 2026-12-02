systems["nasin_nanpa_kijetesantakalu"] = {
	"to": function(input) {
		let num = input.value.expect_nonnegative().expect_int_and_get();
		if (num > 6n ** 625n) throw new OutputTooLargeError();
		return Array(to_base(num, 6n).length).fill("kijetesantakalu").join(" ");
	},

	"from": function(string, base) {
		const words = split_words(string);
		const validWords = new Set(["kijetesantakalu", "kijetesantakaLU", "kijetesantaKAlu", "kijetesanTAkalu", "kijeteSANtakalu", "kijeTEsantakalu", "kiJEtesantakalu"]);
		if (!words.every((word) => validWords.has(word))) throw new InputParseError("Input contains unknown words");
		if (words.includes("kijetesantakalu")) throw new MultiplePossibleOutputsError("Cannot resolve digits without stress denoted");

		words.forEach((word, i) => {
			if (word == "kijetesantakaLU") words[i] = "0";
			if (word == "kijetesantaKAlu") words[i] = "1";
			if (word == "kijetesanTAkalu") words[i] = "2";
			if (word == "kijeteSANtakalu") words[i] = "3";
			if (word == "kijeTEsantakalu") words[i] = "4";
			if (word == "kiJEtesantakalu") words[i] = "5";
		});

		return numstring_to_bigint(words.join(""), 6);
	}
}
