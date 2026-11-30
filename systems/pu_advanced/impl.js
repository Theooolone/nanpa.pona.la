/*
from() output:
{
	result -- One of these values:
		"success" (Success type)
		"success_nonstandard" (Success type, for inputs that are parsable but go against convention or specification)
		"bad input" (Error type, For inputs outside the set the system describes)
		"multiple valid" (Error type, For inputs that can refer to more than one number)
		"output too large" (Error type, For outputs that are too large. Try not to output anything with more than 2000 characters.)
	reason -- if result is an error type, a reason for the fail can optionally be left here
	output -- the output as a string, only included if result is a success type
}
*/

systems["pu_advanced"] = {
	"to": function(input_num) {
		if (!input_num.value.is_positive()) throw new InputUnrepresentableError("Input must be positive");
		if (!input_num.value.is_int()) throw new InputUnrepresentableError("Input must be an integer");
		let num = input_num.value.int_part();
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


