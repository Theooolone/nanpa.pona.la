systems["pu_advanced"] = {
	"to": function(input) {
		if (!input.value.is_positive()) throw new InputUnrepresentableError("Input must be positive");
		if (!input.value.is_int()) throw new InputUnrepresentableError("Input must be an integer");
		let num = input.value.to_int();
		if (num > 50_000n) throw new OutputTooLargeError();
		let output_list = [];
		function num_word(word, size) {
			output_list.push(...Array(Number(num/size)).fill(word));
			num %= size;
		}
		num_word("ale",  100n);
		num_word("mute", 20n);
		num_word("luka", 5n);
		num_word("tu", 2n);
		num_word("wan", 1n);
		return output_list.join(" ");
	},

	"from": function(string, base) {
		const words = split_words(string);
		const validWords = new Set(["ale", "ali", "mute", "luka", "tu", "wan"]);
		if (!words.every((word) => validWords.has(word))) throw new InputParseError("Input contains unknown words");
		let output = 0n;
		for (const word of words) {
			if (word === "ale" || word === "ali") output += 100n;
			if (word === "mute") output += 20n;
			if (word === "luka") output += 5n;
			if (word === "tu") output += 2n;
			if (word === "wan") output += 1n;
		}
		return to_base(output, base);
	}
}


